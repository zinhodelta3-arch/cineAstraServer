import { timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:net';
import { Aedes } from 'aedes';
import { connect } from 'mqtt';
import { ApiError } from '../../utils/ApiError.js';
import { ticketCode } from './backend.js';
import { createStation } from './station.js';

export async function resolveReaderLocation(database, env) {
  const id = env.IOT_LOCATION_ID?.trim();
  const name = env.IOT_LOCATION_NAME?.trim();
  const city = env.IOT_LOCATION_CITY?.trim();
  const state = env.IOT_LOCATION_STATE?.trim().toUpperCase();
  if (id && (name || city || state)) throw new Error('Configure a unidade do IoT por ID ou por nome, cidade e estado.');
  if (id && (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 4294967295)) {
    throw new Error('IOT_LOCATION_ID inválido.');
  }
  if (!id && (!name || !city || !/^[A-Z]{2}$/.test(state ?? ''))) {
    throw new Error('Configure IOT_LOCATION_ID ou IOT_LOCATION_NAME, IOT_LOCATION_CITY e IOT_LOCATION_STATE.');
  }
  const [rows] = await database.execute(
    id
      ? "SELECT id_local FROM locais WHERE status = 'ATIVO' AND id_local = ?"
      : "SELECT id_local FROM locais WHERE status = 'ATIVO' AND nome = ? AND cidade = ? AND estado = ? LIMIT 2",
    id ? [id] : [name, city, state]
  );
  if (rows.length !== 1) throw new Error('A configuração do IoT deve identificar exatamente uma unidade ativa no banco.');
  return String(rows[0].id_local);
}

export async function startAutomaticBridge({ env = process.env, localId, consume, report = console.info }) {
  const device = env.IOT_DEVICE_ID || 'ESP32_CINEMA';
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(device)) throw new Error('IOT_DEVICE_ID inválido.');
  const mode = env.MQTT_EMBUTIDO ?? 'true';
  if (mode !== 'true' && mode !== 'false') throw new Error('MQTT_EMBUTIDO deve ser true ou false.');
  const embedded = mode === 'true';
  const prefix = `cinema/${device}`;
  const scanTopic = `${prefix}/validar`;
  const resultTopic = `${prefix}/resultado`;
  const deviceTopics = new Set([scanTopic, `${prefix}/estado`, `${prefix}/evento`]);
  const shutdown = new AbortController();
  let pending;
  const station = createStation({
    admit: async raw => {
      const code = ticketCode(raw);
      try {
        const result = await consume(code, localId, {
          signal: AbortSignal.any([shutdown.signal, AbortSignal.timeout(4000)]),
        });
        return { approved: true, ticketId: result.id, message: 'Acesso liberado' };
      } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new Error('Não foi possível confirmar o ingresso no backend.');
      }
    },
    onEvent: item => report(`[IoT ${device}] [${item.type}] ${item.message}`),
  });

  function readScan(topic, payload, retained, publish) {
    if (shutdown.signal.aborted || topic !== scanTopic || retained || payload.length > 4096) return;
    let input;
    try { input = JSON.parse(payload.toString()); } catch { return; }
    if (!input || typeof input !== 'object' || Array.isArray(input)) return;
    const reading = station.validate(input);
    pending ??= reading;
    void reading.then(result => {
      if (!shutdown.signal.aborted) publish(JSON.stringify(result));
    }).catch(() => report(`[IoT ${device}] Falha ao responder à leitura.`))
      .finally(() => { if (pending === reading) pending = undefined; });
  }

  if (!embedded) {
    let url;
    try { url = new URL(env.MQTT_URL); } catch { throw new Error('MQTT_URL inválida.'); }
    if (!['mqtt:', 'mqtts:'].includes(url.protocol) || url.username || url.password || url.hash) throw new Error('MQTT_URL inválida.');
    const username = env.MQTT_BRIDGE_USER, password = env.MQTT_BRIDGE_PASSWORD;
    if (!username || !password || username === env.MQTT_USER) {
      throw new Error('Configure credenciais separadas para a ponte no broker externo.');
    }
    const mqtt = connect(url.href, { clientId: `CineAstra_bridge_${device}`, username, password,
      reconnectPeriod: 3000, connectTimeout: 5000, queueQoSZero: false });
    mqtt.on('connect', () => mqtt.subscribe(scanTopic, { qos: 1 }, error =>
      report(error ? `[IoT ${device}] Inscrição MQTT recusada.` : `[IoT ${device}] Leitor disponível na unidade ${localId}.`)));
    mqtt.on('error', () => report(`[IoT ${device}] Falha de conexão MQTT.`));
    mqtt.on('message', (topic, payload, packet) => readScan(topic, payload, packet.retain, result => {
      if (mqtt.connected) mqtt.publish(resultTopic, result, { qos: 1, retain: false });
    }));
    return async () => { shutdown.abort(); await mqtt.endAsync(true); await pending; };
  }

  const rawPort = env.MQTT_PORT ?? '1883';
  const port = Number(rawPort);
  if (!/^\d+$/.test(rawPort) || port < 1 || port > 65535) throw new Error('MQTT_PORT inválida.');
  const username = env.MQTT_USER, password = env.MQTT_PASSWORD;
  if (!username || !password || Buffer.byteLength(password) < 16 || password === 'troque-esta-senha') {
    throw new Error('Configure MQTT_USER e uma MQTT_PASSWORD privada com pelo menos 16 bytes.');
  }
  const broker = await Aedes.createBroker({ id: 'cineastra-automatico', connectTimeout: 10000 });
  const expected = Buffer.from(password);
  broker.authenticate = (client, user, supplied, callback) => {
    const secret = supplied ?? Buffer.alloc(0);
    callback(null, client.id === device && user === username && secret.length === expected.length && timingSafeEqual(secret, expected));
  };
  broker.authorizePublish = (_client, packet, callback) => {
    callback(deviceTopics.has(packet.topic) && !packet.retain ? null : new Error('Publicação MQTT não permitida.'));
  };
  broker.authorizeSubscribe = (_client, subscription, callback) => {
    callback(null, subscription.topic === resultTopic ? subscription : null);
  };
  broker.on('publish', (packet, client) => {
    if (!client) return;
    readScan(packet.topic, packet.payload, packet.retain, result => {
      broker.publish({ topic: resultTopic, payload: Buffer.from(result), qos: 1, retain: false }, error => {
        if (error) report(`[IoT ${device}] Falha ao publicar o resultado MQTT.`);
      });
    });
  });
  const tcp = createServer(broker.handle);
  try {
    await new Promise((resolve, reject) => {
      tcp.once('error', reject);
      tcp.listen(port, '0.0.0.0', () => { tcp.removeListener('error', reject); resolve(); });
    });
  } catch (error) {
    await new Promise(resolve => broker.close(resolve));
    throw error;
  }
  tcp.on('error', () => report(`[IoT ${device}] Falha no servidor MQTT.`));
  report(`[IoT ${device}] MQTT ativo na porta ${port}, unidade ${localId}.`);
  return async () => {
    shutdown.abort();
    await Promise.all([new Promise(resolve => tcp.close(resolve)), new Promise(resolve => broker.close(resolve))]);
    await pending;
  };
}
