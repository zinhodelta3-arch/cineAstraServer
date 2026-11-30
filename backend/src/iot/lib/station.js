import { createHash } from 'node:crypto';

export function createStation({ backend, admit = backend?.admit, token = '', now = Date.now, onEvent = () => {} }) {
  let user = null, active = null, evidence = null;
  const cache = new Map();
  const events = [];
  function log(type, message) {
    const item = { at: new Date(now()).toISOString(), type, message };
    events.unshift(item); events.splice(60); onEvent(item);
  }
  function prune() { for (const [key, entry] of cache) if (now() - entry.at > 120000) cache.delete(key); }
  function authorizeHalf(kind) {
    if (!user || active) throw new Error('Entre como funcionário e aguarde o atendimento atual.');
    if (!['CIE', 'PCD', 'ID_JOVEM', 'IDOSO'].includes(kind)) throw new Error('Tipo de comprovante inválido.');
    evidence = { kind, until: now() + 30000 };
    log('documento', 'Documento conferido para a próxima leitura, por até 30 segundos.');
  }
  async function authenticate(data) {
    if (active) throw new Error('Aguarde a validação atual.');
    const session = data.token ? { token: data.token, user: await backend.me(data.token) } : await backend.login(data.email, data.password);
    token = session.token; user = session.user; evidence = null;
    log('conta', `Funcionário conectado: ${user.name}.`);
    return user;
  }
  async function checkConfiguredToken() {
    if (!token) return;
    try { user = await backend.me(token); log('conta', 'Token configurado autenticado.'); }
    catch { token = ''; user = null; log('erro', 'Token configurado inválido. Entre pela prévia.'); }
  }
  function logout() {
    if (active) throw new Error('Aguarde a validação atual.');
    token = ''; user = null; evidence = null; log('conta', 'Portaria desconectada da conta.');
  }
  async function validate({ id, code }, { retained = false } = {}) {
    if (retained) return { id, approved: false, message: 'Leitura retida ignorada.' };
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{8,100}$/.test(id) || typeof code !== 'string' || code.length > 2048) {
      return { id: typeof id === 'string' ? id.slice(0, 100) : '', approved: false, message: 'Leitura inválida.' };
    }
    prune();
    const fingerprint = createHash('sha256').update(code).digest('hex');
    const previous = cache.get(id);
    if (previous) return previous.fingerprint === fingerprint ? previous.promise : { id, approved: false, message: 'Identificador de leitura repetido com outro código.' };
    if (active) return { id, approved: false, message: 'Portaria ocupada. Aguarde e leia novamente.' };
    if (cache.size >= 1000) return { id, approved: false, message: 'Muitas leituras. Aguarde.' };
    active = id;
    const proof = evidence && evidence.until >= now() ? evidence.kind : undefined;
    evidence = null; // autorização humana vale para uma única tentativa.
    const promise = (async () => {
      log('leitura', 'Consultando ingresso no backend.');
      try {
        const result = await admit(code, token, proof);
        log('liberado', `Entrada registrada para o ingresso #${result.ticketId}.`);
        return { id, ...result };
      } catch (error) {
        if (error.status === 401) { token = ''; user = null; }
        const message = error.message || 'Não foi possível validar o ingresso.';
        log('negado', message);
        return { id, approved: false, message };
      } finally { active = null; }
    })();
    cache.set(id, { at: now(), fingerprint, promise });
    return promise;
  }
  return { validate, authenticate, logout, authorizeHalf, checkConfiguredToken, log,
    status: () => ({ user, busy: Boolean(active), evidence: evidence && evidence.until >= now() ? evidence.kind : null, events: events.slice() }) };
}
