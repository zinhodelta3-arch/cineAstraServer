import { createServer as httpServer } from 'node:http';
import { createServer as tcpServer } from 'node:net';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { timingSafeEqual, createHash } from 'node:crypto';
import { connect } from 'mqtt';
import { Aedes } from 'aedes';
import { createBackend } from './lib/backend.js';
import { createStation } from './lib/station.js';

const root = new URL('./', import.meta.url);
try { process.loadEnvFile(fileURLToPath(new URL('.env', root))); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
const env = process.env;
function port(value, fallback) {
  const n = Number(value ?? fallback);
  if (!Number.isInteger(n) || n < 1 || n > 65535) throw new Error('Porta inválida.');
  return n;
}
const httpPort = port(env.IOT_HTTP_PORT, 8787), mqttPort = port(env.MQTT_PORT, 1883);
const device = env.IOT_DEVICE_ID || 'ESP32_CINEMA';
if (!/^[A-Za-z0-9_-]{1,64}$/.test(device)) throw new Error('IOT_DEVICE_ID inválido.');
const prefix = `cinema/${device}`;
const embedded = (env.MQTT_EMBUTIDO || 'true') === 'true';
const mqttUrl = embedded ? `mqtt://127.0.0.1:${mqttPort}` : env.MQTT_URL;
if (!mqttUrl || !/^mqtts?:\/\//.test(mqttUrl)) throw new Error('MQTT_URL inválida.');
const username = env.MQTT_USER || 'cineastra', password = env.MQTT_PASSWORD || 'troque-esta-senha';
const backendUrl = env.BACKEND_URL || 'http://127.0.0.1:8080';
const station = createStation({ backend: createBackend(backendUrl), token: env.BACKEND_TOKEN,
  onEvent: item => console.log(`[${item.type}] ${item.message}`) });
let broker, tcp, mqtt, deviceState = null, deviceSeen = 0;
const same = (a, b) => {
  const first = Buffer.from(a || ''), second = Buffer.from(b || '');
  return first.length === second.length && timingSafeEqual(first, second);
};
const json = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(body));
};
async function body(req) {
  let content = '';
  for await (const chunk of req) {
    content += chunk;
    if (Buffer.byteLength(content) > 8192) throw new Error('Requisição muito grande.');
  }
  try { return JSON.parse(content); } catch { throw new Error('JSON inválido.'); }
}
const allowedHosts = new Set([`localhost:${httpPort}`, `127.0.0.1:${httpPort}`]);
const allowedOrigins = new Set([...allowedHosts].map(host => `http://${host}`));
const html = await readFile(new URL('previa.html', root), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const scriptHash = createHash('sha256').update(script).digest('base64');

const server = httpServer(async (req, res) => {
  try {
    if (!allowedHosts.has(req.headers.host)) return json(res, 403, { message: 'Host não autorizado.' });
    if (req.headers.origin && !allowedOrigins.has(req.headers.origin)) return json(res, 403, { message: 'Origem não autorizada.' });
    const path = new URL(req.url, 'http://localhost').pathname;
    if (req.method === 'GET' && ['/', '/previa.html'].includes(path)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
        'Content-Security-Policy': `default-src 'none'; script-src 'sha256-${scriptHash}'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`,
        'X-Content-Type-Options': 'nosniff' });
      return res.end(html);
    }
    if (req.method === 'GET' && path === '/api/status') {
      return json(res, 200, { ...station.status(), backendUrl, mqttConnected: mqtt?.connected === true,
        device, deviceOnline: Date.now() - deviceSeen < 12000, deviceState });
    }
    if (req.method !== 'POST') return json(res, 404, { message: 'Rota não encontrada.' });
    if (req.headers['x-iot-ui'] !== '1' || !req.headers['content-type']?.startsWith('application/json')) {
      return json(res, 403, { message: 'Abra a prévia para operar a portaria.' });
    }
    const data = await body(req);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Objeto JSON obrigatório.');
    if (path === '/api/login') {
      if (typeof data.email !== 'string' || typeof data.password !== 'string') throw new Error('Informe e-mail e senha.');
      return json(res, 200, await station.authenticate(data));
    }
    if (path === '/api/token') {
      if (typeof data.token !== 'string' || !/^[A-Za-z0-9_.-]{20,4096}$/.test(data.token)) throw new Error('Token inválido.');
      return json(res, 200, await station.authenticate({ token: data.token }));
    }
    if (path === '/api/logout') { station.logout(); return json(res, 200, { ok: true }); }
    if (path === '/api/validate') {
      const result = await station.validate(data);
      return json(res, 200, result);
    }
    if (path === '/api/half') { station.authorizeHalf(data.kind); return json(res, 200, { ok: true }); }
    return json(res, 404, { message: 'Rota não encontrada.' });
  } catch (error) { json(res, error.status || 400, { message: error.message || 'Falha na operação.' }); }
});
server.requestTimeout = 15000; server.headersTimeout = 10000;

async function listen(server, port, host) {
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, host, resolve); });
}
async function start() {
  await station.checkConfiguredToken();
  if (embedded) {
    broker = await Aedes.createBroker({ id: 'cineastra-local', connectTimeout: 10000, concurrency: 20 });
    broker.authenticate = (_client, user, pass, callback) => callback(null, same(user, username) && same(pass?.toString(), password));
    tcp = tcpServer(broker.handle);
    await listen(tcp, mqttPort, '0.0.0.0');
    console.log(`Broker MQTT iniciado na porta ${mqttPort}.`);
  }
  mqtt = connect(mqttUrl, { clientId: `CineAstra_bridge_${device}`, username, password,
    clean: true, reconnectPeriod: 3000, connectTimeout: 5000, queueQoSZero: false });
  mqtt.on('connect', () => {
    mqtt.subscribe([`${prefix}/validar`, `${prefix}/estado`, `${prefix}/evento`], { qos: 1 }, error => {
      if (error) station.log('erro', 'Falha ao assinar tópicos MQTT.');
      else station.log('mqtt', 'Ponte conectada ao broker MQTT.');
    });
  });
  mqtt.on('error', () => station.log('erro', 'Falha MQTT. Confira endereço, porta e credenciais.'));
  mqtt.on('message', async (topic, payload, packet) => {
    if (packet.retain || payload.length > 4096) return;
    let data;
    try { data = JSON.parse(payload.toString()); } catch { return; }
    if (!data || typeof data !== 'object') return;
    if (topic === `${prefix}/validar`) {
      const result = await station.validate(data);
      if (mqtt.connected) mqtt.publish(`${prefix}/resultado`, JSON.stringify(result), { qos: 1, retain: false });
    } else if (topic === `${prefix}/estado`) {
      deviceSeen = Date.now();
      if (['NORMAL', 'PROCESSANDO', 'LIBERADO', 'NEGADO', 'FECHADO'].includes(data.state)) {
        deviceState = { state: data.state, presence: data.presence === true };
      }
    } else if (topic === `${prefix}/evento` && data.event === 'PASSAGEM') {
      station.log('passagem', 'Sensor 2 confirmou a passagem.');
    }
  });
  await listen(server, httpPort, '127.0.0.1');
  console.log(`Prévia: http://localhost:${httpPort}/previa.html`);
  console.log(`Backend: ${backendUrl} | Dispositivo: ${device}`);
  console.log('Abra a prévia e entre com uma conta da equipe.');
}
async function stop() {
  mqtt?.end(true); server.close(); tcp?.close();
  if (broker) broker.close();
  setTimeout(() => process.exit(process.exitCode || 0), 200).unref();
}
process.on('SIGINT', stop); process.on('SIGTERM', stop);
start().catch(error => { console.error(`Não foi possível iniciar: ${error.message}`); stop(); process.exitCode = 1; });
