/**
 * API HTTP JSON para clientes externos (app mobile, integrações, CLI).
 *
 * Endpoint: a URL /exec da Web App.
 *   POST /exec
 *   Content-Type: application/json
 *   { "action": "signIn", "payload": { "email": "...", "password": "..." } }
 *
 * Também aceita o payload "achatado":
 *   { "action": "signIn", "email": "...", "password": "..." }
 *
 * Resposta:
 *   { "apiVersion": 1, "requestId": "...", "ok": true, "data": {...} }
 *   { "apiVersion": 1, "requestId": "...", "ok": false, "error": { "code": "...", "message": "..." } }
 *
 * Observações:
 * - O Apps Script não permite definir cabeçalhos HTTP (inclusive CORS);
 *   clientes nativos não são afetados, mas fetch em navegador/WebView exige
 *   contorno (ver docs/MOBILE_API.md).
 * - A Web App precisa estar publicada com acesso "Qualquer pessoa".
 */

var API_VERSION = 1;
var API_MAX_BODY_BYTES = 64 * 1024;

/**
 * Ações expostas. As chaves são normalizadas (minúsculas, sem `_`, `-` ou
 * espaços), então `sign_in`, `signIn` e `SIGNIN` funcionam igual.
 */
var API_ACTIONS = {
  bootstrap: 'bootstrap',
  signup: 'signUp',
  register: 'signUp',
  signin: 'signIn',
  login: 'signIn',
  signinwithgoogle: 'signInWithGoogle',
  googlesignin: 'signInWithGoogle',
  updateprofile: 'updateProfile',
  editprofile: 'updateProfile',
  changepassword: 'changePassword',
  requestpasswordreset: 'requestPasswordReset',
  forgotpassword: 'requestPasswordReset',
  resetpassword: 'resetPassword',
  me: 'me',
  session: 'me',
  signout: 'signOut',
  logout: 'signOut',
};

function doPost(e) {
  return handleApiPost_(e);
}

/**
 * Handler principal da API. Sempre devolve HTTP 200 com um envelope JSON,
 * porque o ContentService do Apps Script não permite escolher status code.
 *
 * @param {GoogleAppsScript.Events.DoPost} e
 * @returns {GoogleAppsScript.Content.TextOutput}
 */
function handleApiPost_(e) {
  var requestId = Utilities.getUuid();
  var request;

  try {
    request = parseApiRequest_(e);
  } catch (err) {
    return apiJson_(
      fail_('invalid_request', err.message || 'Corpo da requisição inválido.'),
      requestId
    );
  }

  var actionKey = normalizeApiAction_(request.action);
  var method = API_ACTIONS[actionKey];
  if (!method) {
    return apiJson_(
      fail_(
        'unknown_action',
        'Ação "' + String(request.action || '') + '" não existe. Consulte docs/MOBILE_API.md.'
      ),
      requestId
    );
  }

  var payload = extractApiPayload_(request);
  return apiJson_(runApi_(method, payload), requestId);
}

function parseApiRequest_(e) {
  var contents = e && e.postData && e.postData.contents;
  if (!contents) {
    throw new Error('Corpo da requisição vazio.');
  }
  if (contents.length > API_MAX_BODY_BYTES) {
    throw new Error('Requisição muito grande.');
  }

  var parsed;
  try {
    parsed = JSON.parse(contents);
  } catch (_err) {
    throw new Error('Envie um JSON válido no corpo da requisição.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('O corpo da requisição deve ser um objeto JSON.');
  }
  return parsed;
}

function normalizeApiAction_(action) {
  return String(action || '')
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
}

function extractApiPayload_(request) {
  var payload = request.payload;
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    payload = {};
    var keys = Object.keys(request);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      if (key === 'action' || key === 'payload' || key === 'token') continue;
      payload[key] = request[key];
    }
  } else {
    payload = Object.assign({}, payload);
  }

  if (request.token && !payload.token) {
    payload.token = request.token;
  }
  return payload;
}

/**
 * @param {{ok: boolean, data?: *, error?: *}} result
 * @param {string} requestId
 */
function apiJson_(result, requestId) {
  var output = {
    apiVersion: API_VERSION,
    requestId: requestId,
    ok: !!result.ok,
  };

  if (result.ok) {
    output.data = result.data;
  } else {
    output.error = result.error || {
      code: 'server_error',
      message: 'Não foi possível concluir a operação.',
    };
  }

  return ContentService.createTextOutput(JSON.stringify(output)).setMimeType(
    ContentService.MimeType.JSON
  );
}
