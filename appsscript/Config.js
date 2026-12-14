/**
 * Configuração central da aplicação.
 * Os valores podem ser sobrescritos por Script Properties
 * (Configurações do projeto > Propriedades do script).
 */

var APP_DEFAULTS = {
  appName: 'AFL Engenharia',
  sessionTtlMinutes: 60 * 24 * 7, // 7 dias
  resetTtlMinutes: 30,
  hashIterations: 600,
  maxLoginAttempts: 8,
  loginAttemptWindowSeconds: 60 * 15,
};

function getProp_(key) {
  try {
    return PropertiesService.getScriptProperties().getProperty(key);
  } catch (_err) {
    return null;
  }
}

function setProp_(key, value) {
  PropertiesService.getScriptProperties().setProperty(key, String(value));
}

function appName_() {
  return getProp_('APP_NAME') || APP_DEFAULTS.appName;
}

function isDevMode_() {
  return String(getProp_('DEV_MODE')).toLowerCase() === 'true';
}

function googleClientId_() {
  return String(getProp_('GOOGLE_CLIENT_ID') || '').trim();
}

/**
 * E-mails promovidos a administrador (separados por vírgula).
 * Funciona como override de bootstrap, mesmo que a coluna `role` diga member.
 *
 * @returns {string[]}
 */
function adminEmails_() {
  var raw = String(getProp_('ADMIN_EMAILS') || '');
  var seen = {};
  var emails = [];
  var parts = raw.split(',');
  for (var i = 0; i < parts.length; i++) {
    var email = normalizeEmail_(parts[i]);
    if (!email || seen[email]) continue;
    seen[email] = true;
    emails.push(email);
  }
  return emails;
}

/**
 * Client IDs aceitos na validação de ID tokens do Google.
 * Use GOOGLE_CLIENT_ID para o cliente Web (GIS) e GOOGLE_CLIENT_IDS para
 * clientes Android/iOS adicionais, separados por vírgula.
 *
 * @returns {string[]}
 */
function googleAudiences_() {
  var raw = [
    String(getProp_('GOOGLE_CLIENT_ID') || ''),
    String(getProp_('GOOGLE_CLIENT_IDS') || ''),
  ].join(',');
  var seen = {};
  var audiences = [];
  var parts = raw.split(',');
  for (var i = 0; i < parts.length; i++) {
    var value = String(parts[i] || '').trim();
    if (!value || seen[value]) continue;
    seen[value] = true;
    audiences.push(value);
  }
  return audiences;
}

/**
 * Base do link de redefinição enviado por e-mail. Quando definida, permite
 * deep links de apps mobile (ex.: `afldocs://reset` ou um universal link).
 */
function resetLinkBase_() {
  return String(getProp_('RESET_LINK_BASE') || '').trim();
}

/** Envelope de sucesso. */
function ok_(data) {
  return { ok: true, data: data };
}

/** Envelope de erro. */
function fail_(code, message) {
  return { ok: false, error: { code: code, message: message } };
}

function nowIso_() {
  return new Date().toISOString();
}

function addMinutesIso_(minutes) {
  return new Date(Date.now() + minutes * 60 * 1000).toISOString();
}

function isExpiredIso_(iso) {
  var time = Date.parse(iso);
  return isNaN(time) || time <= Date.now();
}

function toIso_(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  var date = new Date(value);
  return isNaN(date.getTime()) ? String(value) : date.toISOString();
}

/** Lock global para operações de escrita. */
function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}
