export class BackendError extends Error {
  constructor(message, status = 503) { super(message); this.status = status; }
}
const staffRoles = ['ADMIN', 'SUPERVISOR', 'COLABORADOR'];
export const isStaff = user => staffRoles.includes(user?.role) && user?.status === 'ATIVO';

export function ticketCode(raw) {
  if (typeof raw !== 'string' || raw.length > 2048) throw new BackendError('QR Code inválido.', 422);
  let code = raw.trim();
  // O QR atual do site contém diretamente ticket.code. Aceita também {code}.
  if (code.startsWith('{')) {
    try { code = JSON.parse(code).code; } catch { throw new BackendError('QR Code inválido.', 422); }
  }
  if (typeof code !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(code)) {
    throw new BackendError('Leia o QR do ingresso. Número de pedido não é código de entrada.', 422);
  }
  return code;
}

export function createBackend(baseUrl, { fetchImpl = fetch, timeout = 4000 } = {}) {
  const url = new URL(baseUrl);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('BACKEND_URL deve ser a raiz do backend, por exemplo http://127.0.0.1:8080');
  }
  async function request(path, { token, body, method = body ? 'POST' : 'GET' } = {}) {
    let response;
    try {
      response = await fetchImpl(new URL(path, url), {
        method, redirect: 'error', signal: AbortSignal.timeout(timeout),
        headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {})
      });
    } catch { throw new BackendError('Backend sem resposta. Confira a URL e se ele está iniciado.'); }
    let result;
    try { result = await response.json(); } catch { throw new BackendError('Backend devolveu uma resposta inválida.'); }
    if (!response.ok || result.success !== true) {
      const message = result.error?.message ?? result.message;
      throw new BackendError(typeof message === 'string' ? message.slice(0, 180) : `Backend recusou a operação (${response.status}).`, response.status);
    }
    return result.data;
  }
  async function me(token) {
    if (!token) throw new BackendError('Entre com uma conta de funcionário na prévia.', 401);
    const user = await request('/api/users/me', { token });
    if (!isStaff(user)) throw new BackendError('Use uma conta ativa de administrador, supervisor ou colaborador.', 403);
    return { id: user.id, name: user.name, role: user.role };
  }
  async function login(email, password) {
    const data = await request('/api/auth/login', { body: { email, password, profile: 'EQUIPE' } });
    if (!data?.accessToken) throw new BackendError('Sua conta exige uma etapa adicional. Conclua o login no site e use o accessToken.', 401);
    return { token: data.accessToken, user: await me(data.accessToken) };
  }
  async function admit(raw, token, evidence) {
    if (!token) throw new BackendError('Portaria sem funcionário autenticado.', 401);
    const code = ticketCode(raw);
    const body = { code }; // Sem sessão fixa: o próprio ticket define sua sessão.
    const checked = await request('/api/tickets/validate', { token, body });
    if (checked?.type !== 'INGRESSO_SESSAO') throw new BackendError('Este QR não é um ingresso de cinema.', 409);
    if (checked.valid !== true || checked.status !== 'GERADO') throw new BackendError('Ingresso indisponível: usado, expirado, cancelado ou pedido sem pagamento.', 409);
    if (checked.halfEvidenceRequired) {
      if (!['CIE', 'PCD', 'ID_JOVEM', 'IDOSO'].includes(evidence)) {
        throw new BackendError('Meia-entrada: confira o documento e autorize uma leitura na prévia.', 422);
      }
      body.halfEvidenceType = evidence;
    }
    // Só autoriza após a confirmação transacional. A validação isolada não consome.
    const used = await request('/api/tickets/consume', { token, body });
    if (used?.type !== 'INGRESSO_SESSAO' || used.status !== 'UTILIZADO' || used.presence !== 'DENTRO') {
      throw new BackendError('Não foi possível confirmar a entrada. Confira o ticket no backend.');
    }
    return { approved: true, ticketId: used.id, message: 'Acesso liberado' };
  }
  return { request, me, login, admit };
}
