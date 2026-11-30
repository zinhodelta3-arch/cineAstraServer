import test from 'node:test';
import assert from 'node:assert/strict';
import { createBackend, ticketCode } from '../lib/backend.js';
import { createStation } from '../lib/station.js';

const code = 'a'.repeat(43);
const user = { id: '4', name: 'Operador', role: 'COLABORADOR', status: 'ATIVO' };
function fixture(overrides = {}) {
  const calls = [];
  const fake = async (url, init) => {
    const path = url.pathname, body = init.body && JSON.parse(init.body);
    calls.push({ path, body, auth: init.headers.Authorization });
    const values = {
      '/api/auth/login': { accessToken: 'token-equipe', user },
      '/api/users/me': user,
      '/api/tickets/validate': { id: '7', type: 'INGRESSO_SESSAO', status: 'GERADO', valid: true, halfEvidenceRequired: false },
      '/api/tickets/consume': { id: '7', type: 'INGRESSO_SESSAO', status: 'UTILIZADO', presence: 'DENTRO' }, ...overrides
    };
    const value = values[path];
    if (value instanceof Error) throw value;
    return value instanceof Response ? value : Response.json({ success: true, data: value });
  };
  return { calls, backend: createBackend('http://localhost:8080', { fetchImpl: fake }) };
}
test('contrato real: valida, consome e envia Bearer, sem sessão fixa', async () => {
  const { backend, calls } = fixture();
  assert.equal((await backend.admit(code, 'token-equipe')).approved, true);
  assert.deepEqual(calls.map(c => c.path), ['/api/tickets/validate', '/api/tickets/consume']);
  assert.deepEqual(calls[1].body, { code });
  assert.equal(calls[0].auth, 'Bearer token-equipe');
});
test('login usa profile EQUIPE e exige conta ativa com perfil de funcionário', async () => {
  const { backend, calls } = fixture();
  assert.equal((await backend.login('a@b.com', 'senha')).user.role, 'COLABORADOR');
  assert.deepEqual(calls[0].body, { email: 'a@b.com', password: 'senha', profile: 'EQUIPE' });
  const client = fixture({ '/api/users/me': { ...user, role: 'CLIENTE' } });
  await assert.rejects(client.backend.me('token'), /conta ativa/);
});
test('QR do site é código de 43 caracteres; ID de pedido nunca vira ingresso', () => {
  assert.equal(ticketCode(code), code);
  assert.equal(ticketCode(JSON.stringify({ code })), code);
  for (const invalid of ['12345', 'CineAstra:12345', '{}', '{', '', 'https://site/pedido/4']) assert.throws(() => ticketCode(invalid));
});
for (const status of ['UTILIZADO', 'CANCELADO', 'EXPIRADO']) {
  test(`não consome nem libera ticket ${status}`, async () => {
    const { backend, calls } = fixture({ '/api/tickets/validate': { type: 'INGRESSO_SESSAO', status, valid: false } });
    await assert.rejects(backend.admit(code, 'token'), /indisponível/);
    assert.equal(calls.length, 1);
  });
}
for (const type of ['RETIRADA_INSUMO', 'ACESSO_STREAMING']) {
  test(`não consome QR de ${type}`, async () => {
    const { backend, calls } = fixture({ '/api/tickets/validate': { type, status: 'GERADO', valid: true } });
    await assert.rejects(backend.admit(code, 'token'), /não é um ingresso/);
    assert.equal(calls.length, 1);
  });
}
test('meia exige conferência e envia apenas o tipo reconhecido pelo backend', async () => {
  const checked = { type: 'INGRESSO_SESSAO', status: 'GERADO', valid: true, halfEvidenceRequired: true };
  const { backend, calls } = fixture({ '/api/tickets/validate': checked });
  await assert.rejects(backend.admit(code, 'token'), /Meia-entrada/);
  assert.equal(calls.length, 1);
  assert.equal((await backend.admit(code, 'token', 'CIE')).approved, true);
  assert.deepEqual(calls.at(-1).body, { code, halfEvidenceType: 'CIE' });
  const full = fixture(); await full.backend.admit(code, 'token', 'CIE');
  assert.deepEqual(full.calls[1].body, { code });
});
test('não libera se consume encontrar conflito depois de validate', async () => {
  const { backend } = fixture({ '/api/tickets/consume': Response.json({ success: false, error: { message: 'Ticket já consumido' } }, { status: 409 }) });
  await assert.rejects(backend.admit(code, 'token'), /já consumido/);
});
test('sem conexão, sem token e resposta inesperada falham sem liberar', async () => {
  const { backend } = fixture({ '/api/tickets/validate': new Error('ECONNREFUSED') });
  await assert.rejects(backend.admit(code, 'token'), /sem resposta/);
  await assert.rejects(backend.admit(code, ''), /autenticado/);
  const odd = fixture({ '/api/tickets/consume': { type: 'INGRESSO_SESSAO', status: 'GERADO' } });
  await assert.rejects(odd.backend.admit(code, 'token'), /confirmar a entrada/);
});
test('reentrega MQTT com mesmo ID utiliza ticket uma vez; outro código com mesmo ID é negado', async () => {
  let done, count = 0;
  const station = createStation({ backend: { admit: () => {count++; return new Promise(resolve => {done = resolve;});} }, token: 'token' });
  const a = station.validate({ id: 'request_123', code }), b = station.validate({ id: 'request_123', code });
  assert.equal(station.status().busy, true);
  assert.equal((await station.validate({ id: 'other_12345', code })).approved, false);
  assert.equal((await station.validate({ id: 'request_123', code: 'b'.repeat(43) })).approved, false);
  done({ approved: true, ticketId: '7' });
  assert.deepEqual(await a, await b); assert.equal(count, 1); assert.equal(station.status().busy, false);
  assert.equal((await station.validate({ id: 'request_123', code })).approved, true); assert.equal(count, 1);
});
test('autorização de meia vale uma tentativa e expira após 30s', async () => {
  let time = 100000, proofs = [];
  const station = createStation({ now: () => time, backend: { me: async () => user, admit: async (c, t, proof) => {proofs.push(proof); return { approved: true, ticketId: '7' };} } });
  await station.authenticate({ token: 'token' }); station.authorizeHalf('CIE');
  await station.validate({ id: 'request_001', code }); await station.validate({ id: 'request_002', code });
  station.authorizeHalf('PCD'); time += 30001; await station.validate({ id: 'request_003', code });
  assert.deepEqual(proofs, ['CIE', undefined, undefined]);
});
test('mensagem MQTT retida não valida e não consome', async () => {
  let called = false;
  const station = createStation({ backend: { admit: () => {called = true;} } });
  assert.equal((await station.validate({ id: 'request_001', code }, { retained: true })).approved, false);
  assert.equal(called, false);
});
