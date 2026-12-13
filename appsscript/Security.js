/**
 * Utilitários de segurança: normalização, validação, hashing e tokens.
 *
 * Observação: o Apps Script não expõe PBKDF2/bcrypt nativos. Usamos um KDF
 * iterado com SHA-256 (salt aleatório por usuário). É adequado para o
 * cenário de baixo volume desta aplicação, mas não substitui Argon2/bcrypt
 * em um backend dedicado.
 */

var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var PASSWORD_MIN_LENGTH = 8;
var PASSWORD_MAX_LENGTH = 128;

function normalizeEmail_(value) {
  return String(value || '').trim().toLowerCase();
}

function isValidEmail_(email) {
  return EMAIL_PATTERN.test(email) && email.length <= 254;
}

function normalizeName_(value) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * @returns {{code: string, message: string}|null}
 */
function passwordError_(password) {
  var value = String(password || '');
  if (value.length < PASSWORD_MIN_LENGTH) {
    return {
      code: 'weak_password',
      message: 'A senha precisa ter pelo menos ' + PASSWORD_MIN_LENGTH + ' caracteres.',
    };
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    return { code: 'weak_password', message: 'A senha é muito longa.' };
  }
  if (!/[a-zA-Z]/.test(value) || !/[0-9]/.test(value)) {
    return {
      code: 'weak_password',
      message: 'Use pelo menos uma letra e um número na senha.',
    };
  }
  return null;
}

function makeSalt_() {
  return Utilities.getUuid().replace(/-/g, '');
}

function randomToken_() {
  return (
    Utilities.getUuid().replace(/-/g, '') +
    Utilities.getUuid().replace(/-/g, '')
  );
}

function toHex_(bytes) {
  var out = '';
  for (var i = 0; i < bytes.length; i++) {
    var hex = (bytes[i] & 0xff).toString(16);
    out += hex.length === 1 ? '0' + hex : hex;
  }
  return out;
}

function sha256Hex_(value) {
  return toHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(value)));
}

/**
 * Deriva a senha com SHA-256 iterado.
 * Formato armazenado: sha256x<iterations>$<salt>$<base64>
 */
function hashPassword_(password, salt, iterations) {
  var rounds = iterations || APP_DEFAULTS.hashIterations;
  var bytes = Utilities.newBlob(salt + ':' + password, 'text/plain', 'pwd').getBytes();
  for (var i = 0; i < rounds; i++) {
    bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes);
  }
  return 'sha256x' + rounds + '$' + salt + '$' + Utilities.base64Encode(bytes);
}

function verifyPassword_(password, stored) {
  if (!stored) return false;
  var parts = String(stored).split('$');
  if (parts.length !== 3 || parts[0].indexOf('sha256x') !== 0) return false;
  var rounds = parseInt(parts[0].slice('sha256x'.length), 10);
  if (!rounds || rounds < 1 || rounds > 100000) return false;
  var candidate = hashPassword_(password, parts[1], rounds);
  return safeEquals_(candidate, stored);
}

/** Comparação em tempo constante para valores de mesmo tamanho. */
function safeEquals_(a, b) {
  var left = String(a);
  var right = String(b);
  if (left.length !== right.length) return false;
  var diff = 0;
  for (var i = 0; i < left.length; i++) {
    diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return diff === 0;
}

function authError_(code, message) {
  var error = new Error(message);
  error.code = code;
  return error;
}

/* ------------------------- Throttle de login ------------------------ */

function loginThrottleKey_(email) {
  return 'login:' + sha256Hex_(email).slice(0, 24);
}

function isLoginThrottled_(email) {
  var raw = CacheService.getScriptCache().get(loginThrottleKey_(email));
  if (!raw) return false;
  try {
    return JSON.parse(raw).count >= APP_DEFAULTS.maxLoginAttempts;
  } catch (_err) {
    return false;
  }
}

function registerLoginFailure_(email) {
  var cache = CacheService.getScriptCache();
  var key = loginThrottleKey_(email);
  var data = { count: 0 };
  var raw = cache.get(key);
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch (_err) {
      data = { count: 0 };
    }
  }
  data.count = (data.count || 0) + 1;
  cache.put(key, JSON.stringify(data), APP_DEFAULTS.loginAttemptWindowSeconds);
}

function clearLoginFailures_(email) {
  CacheService.getScriptCache().remove(loginThrottleKey_(email));
}
