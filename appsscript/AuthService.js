/**
 * Regras de negócio de autenticação.
 * Todos os métodos retornam um envelope { ok, data } ou { ok, error }.
 */

var AuthService = {
  bootstrap: function () {
    return ok_({
      appName: appName_(),
      googleClientId: googleClientId_(),
      devMode: isDevMode_(),
      googleSessionAvailable: !!activeGoogleIdentity_(),
    });
  },

  signUp: function (payload) {
    var name = normalizeName_(payload.name);
    var email = normalizeEmail_(payload.email);
    var password = String(payload.password || '');

    if (name.length < 2 || name.length > 120) {
      return fail_('invalid_name', 'Informe seu nome completo.');
    }
    if (!isValidEmail_(email)) {
      return fail_('invalid_email', 'Informe um e-mail válido.');
    }
    var passwordIssue = passwordError_(password);
    if (passwordIssue) {
      return fail_(passwordIssue.code, passwordIssue.message);
    }

    return withLock_(function () {
      if (findUserByEmail_(email)) {
        return fail_(
          'email_in_use',
          'Já existe uma conta com este e-mail. Tente entrar ou recuperar a senha.'
        );
      }
      var now = nowIso_();
      var user = {
        id: Utilities.getUuid(),
        name: name,
        email: email,
        passwordHash: hashPassword_(password, makeSalt_(), APP_DEFAULTS.hashIterations),
        provider: 'password',
        status: 'active',
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now,
        role: 'member',
      };
      insertUser_(user);
      return startSession_(user);
    });
  },

  signIn: function (payload) {
    var email = normalizeEmail_(payload.email);
    var password = String(payload.password || '');

    if (!isValidEmail_(email) || !password) {
      return fail_('invalid_credentials', 'Informe um e-mail e uma senha válidos.');
    }
    if (isLoginThrottled_(email)) {
      return fail_(
        'too_many_attempts',
        'Muitas tentativas sem sucesso. Aguarde alguns minutos e tente novamente.'
      );
    }

    var user = findUserByEmail_(email);
    if (!user || !user.passwordHash || !verifyPassword_(password, user.passwordHash)) {
      registerLoginFailure_(email);
      return fail_('invalid_credentials', 'E-mail ou senha incorretos.');
    }
    if (user.status !== 'active') {
      return fail_('account_disabled', 'Esta conta está desativada.');
    }

    clearLoginFailures_(email);
    var now = nowIso_();
    var updated = withLock_(function () {
      var current = findUserById_(user.id);
      if (!current) return null;
      current.lastLoginAt = now;
      current.updatedAt = now;
      return updateUser_(current);
    });
    if (!updated) {
      return fail_('invalid_credentials', 'E-mail ou senha incorretos.');
    }
    return startSession_(updated);
  },

  signInWithGoogle: function (payload) {
    var identity;
    try {
      identity = resolveGoogleIdentity_(payload);
    } catch (err) {
      return fail_(
        err.code || 'google_failed',
        err.message || 'Não foi possível validar sua conta Google.'
      );
    }

    if (!identity || !identity.email) {
      return fail_(
        'google_unavailable',
        'Não foi possível identificar sua conta Google. Entre com e-mail e senha ou peça ao administrador para configurar o Client ID do Google.'
      );
    }

    return withLock_(function () {
      var user = findUserByEmail_(identity.email);
      var now = nowIso_();

      if (user) {
        if (user.status !== 'active') {
          return fail_('account_disabled', 'Esta conta está desativada.');
        }
        user.lastLoginAt = now;
        user.updatedAt = now;
        if (!user.name && identity.name) user.name = identity.name;
        updateUser_(user);
      } else {
        user = {
          id: Utilities.getUuid(),
          name: identity.name || identity.email.split('@')[0],
          email: identity.email,
          passwordHash: '',
          provider: 'google',
          status: 'active',
          createdAt: now,
          updatedAt: now,
          lastLoginAt: now,
          role: 'member',
        };
        insertUser_(user);
      }
      return startSession_(user);
    });
  },

  updateProfile: function (payload) {
    var token = String(payload.token || '').trim();
    var name = normalizeName_(payload.name);
    var email = normalizeEmail_(payload.email);

    if (!token) {
      return fail_('session_expired', 'Sua sessão expirou. Entre novamente.');
    }
    if (name.length < 2 || name.length > 120) {
      return fail_('invalid_name', 'Informe seu nome completo.');
    }
    if (name.split(' ').length < 2) {
      return fail_('invalid_name', 'Informe nome e sobrenome.');
    }
    if (!isValidEmail_(email)) {
      return fail_('invalid_email', 'Informe um e-mail válido.');
    }

    return withLock_(function () {
      var session = findValidSessionByToken_(token);
      if (!session) {
        return fail_('session_expired', 'Sua sessão expirou. Entre novamente.');
      }
      var user = findUserById_(session.userId);
      if (!user || user.status !== 'active') {
        return fail_('session_expired', 'Sua sessão expirou. Entre novamente.');
      }

      if (user.email !== email) {
        if (user.provider === 'google') {
          return fail_(
            'email_locked_google',
            'O e-mail desta conta é gerenciado pelo Google e não pode ser alterado aqui.'
          );
        }
        var existing = findUserByEmail_(email);
        if (existing && existing.id !== user.id) {
          return fail_('email_in_use', 'Já existe uma conta com este e-mail.');
        }
      }

      user.name = name;
      user.email = email;
      user.updatedAt = nowIso_();
      updateUser_(user);

      return ok_({ user: publicUser_(user) });
    });
  },

  changePassword: function (payload) {
    var token = String(payload.token || '').trim();
    var currentPassword = String(payload.currentPassword || '');
    var newPassword = String(payload.newPassword || '');

    if (!token) {
      return fail_('session_expired', 'Sua sessão expirou. Entre novamente.');
    }
    var passwordIssue = passwordError_(newPassword);
    if (passwordIssue) {
      return fail_(passwordIssue.code, passwordIssue.message);
    }

    return withLock_(function () {
      var session = findValidSessionByToken_(token);
      if (!session) {
        return fail_('session_expired', 'Sua sessão expirou. Entre novamente.');
      }
      var user = findUserById_(session.userId);
      if (!user || user.status !== 'active') {
        return fail_('session_expired', 'Sua sessão expirou. Entre novamente.');
      }

      if (user.passwordHash) {
        if (!currentPassword || !verifyPassword_(currentPassword, user.passwordHash)) {
          return fail_('invalid_password', 'A senha atual está incorreta.');
        }
      }

      user.passwordHash = hashPassword_(
        newPassword,
        makeSalt_(),
        APP_DEFAULTS.hashIterations
      );
      user.updatedAt = nowIso_();
      updateUser_(user);

      // Mantém a sessão atual e encerra as demais.
      deleteOtherSessionsForUser_(user.id, session.tokenHash);

      return ok_({ changed: true, user: publicUser_(user) });
    });
  },

  listUsers: function (payload) {
    var context = adminContext_(payload.token);
    if (context.error) return context.error;

    var users = readUsers_().map(publicUser_);
    users.sort(function (a, b) {
      return a.name.localeCompare(b.name, 'pt-BR');
    });
    return ok_({ users: users });
  },

  createManagedUser: function (payload) {
    var context = adminContext_(payload.token);
    if (context.error) return context.error;

    var name = normalizeName_(payload.name);
    var email = normalizeEmail_(payload.email);
    var password = String(payload.password || '');
    var role = payload.role === 'admin' ? 'admin' : 'member';

    if (name.split(' ').length < 2 || name.length > 120) {
      return fail_('invalid_name', 'Informe nome e sobrenome.');
    }
    if (!isValidEmail_(email)) {
      return fail_('invalid_email', 'Informe um e-mail válido.');
    }
    var passwordIssue = passwordError_(password);
    if (passwordIssue) {
      return fail_(passwordIssue.code, passwordIssue.message);
    }
    if (adminEmails_().indexOf(email) !== -1) {
      role = 'admin';
    }

    return withLock_(function () {
      if (findUserByEmail_(email)) {
        return fail_('email_in_use', 'Já existe uma conta com este e-mail.');
      }

      var now = nowIso_();
      var user = {
        id: Utilities.getUuid(),
        name: name,
        email: email,
        passwordHash: hashPassword_(
          password,
          makeSalt_(),
          APP_DEFAULTS.hashIterations
        ),
        provider: 'password',
        status: 'active',
        createdAt: now,
        updatedAt: now,
        lastLoginAt: null,
        role: role,
      };
      insertUser_(user);
      return ok_({ user: publicUser_(user) });
    });
  },

  updateManagedUser: function (payload) {
    var context = adminContext_(payload.token);
    if (context.error) return context.error;

    var userId = String(payload.userId || '').trim();
    var name = normalizeName_(payload.name);
    var email = normalizeEmail_(payload.email);
    var role = payload.role === 'admin' ? 'admin' : 'member';
    var status = payload.status === 'disabled' ? 'disabled' : 'active';

    if (!userId) {
      return fail_('not_found', 'Usuário não encontrado.');
    }
    if (name.split(' ').length < 2 || name.length > 120) {
      return fail_('invalid_name', 'Informe nome e sobrenome.');
    }
    if (!isValidEmail_(email)) {
      return fail_('invalid_email', 'Informe um e-mail válido.');
    }
    if (adminEmails_().indexOf(email) !== -1) {
      role = 'admin';
    }

    return withLock_(function () {
      var target = findUserById_(userId);
      if (!target) {
        return fail_('not_found', 'Usuário não encontrado.');
      }

      if (target.email !== email) {
        if (target.provider === 'google') {
          return fail_(
            'email_locked_google',
            'O e-mail de uma conta Google não pode ser alterado por aqui.'
          );
        }
        var existing = findUserByEmail_(email);
        if (existing && existing.id !== target.id) {
          return fail_('email_in_use', 'Já existe uma conta com este e-mail.');
        }
      }

      var isSelf = target.id === context.user.id;
      if (isSelf && (role !== 'admin' || status !== 'active')) {
        return fail_(
          'cannot_change_self',
          'Você não pode remover seu próprio acesso de administrador.'
        );
      }

      var wasActiveAdmin =
        target.status === 'active' && roleForUser_(target) === 'admin';
      var losesAdmin = role !== 'admin' || status !== 'active';
      if (wasActiveAdmin && losesAdmin && countActiveAdmins_() <= 1) {
        return fail_(
          'last_admin',
          'É necessário manter pelo menos um administrador ativo.'
        );
      }

      target.name = name;
      target.email = email;
      target.role = role;
      target.status = status;
      target.updatedAt = nowIso_();
      updateUser_(target);

      if (status !== 'active') {
        deleteSessionsForUser_(target.id);
      }

      return ok_({ user: publicUser_(target) });
    });
  },

  deleteManagedUser: function (payload) {
    var context = adminContext_(payload.token);
    if (context.error) return context.error;

    var userId = String(payload.userId || '').trim();
    if (!userId) {
      return fail_('not_found', 'Usuário não encontrado.');
    }

    return withLock_(function () {
      var target = findUserById_(userId);
      if (!target) {
        return fail_('not_found', 'Usuário não encontrado.');
      }
      if (target.id === context.user.id) {
        return fail_(
          'cannot_delete_self',
          'Você não pode excluir sua própria conta.'
        );
      }
      if (
        target.status === 'active' &&
        roleForUser_(target) === 'admin' &&
        countActiveAdmins_() <= 1
      ) {
        return fail_(
          'last_admin',
          'É necessário manter pelo menos um administrador ativo.'
        );
      }

      deleteSessionsForUser_(target.id);
      deleteResetsForUser_(target.id);
      deleteUserById_(target.id);
      return ok_({ deleted: true });
    });
  },

  requestPasswordReset: function (payload) {
    var email = normalizeEmail_(payload.email);
    if (!isValidEmail_(email)) {
      return fail_('invalid_email', 'Informe um e-mail válido.');
    }

    // Resposta genérica para não revelar se o e-mail existe.
    var result = { delivered: true };
    var user = findUserByEmail_(email);

    if (user && user.status === 'active') {
      var token = randomToken_();
      var createdAt = nowIso_();
      var expiresAt = addMinutesIso_(APP_DEFAULTS.resetTtlMinutes);

      withLock_(function () {
        deleteResetsForUser_(user.id);
        insertReset_({
          tokenHash: sha256Hex_(token),
          userId: user.id,
          createdAt: createdAt,
          expiresAt: expiresAt,
        });
      });

      var link = buildResetLink_(token);
      var emailSent = false;
      if (link) {
        try {
          sendResetEmail_(user, link);
          emailSent = true;
        } catch (err) {
          console.error('Falha ao enviar e-mail de recuperação.', err);
        }
      } else {
        console.error(
          'Não foi possível montar o link de recuperação. Publique a Web App antes de usar a recuperação por e-mail.'
        );
      }

      if (isDevMode_()) {
        result.devToken = token;
        result.resetLink = link || '#/reset?token=' + encodeURIComponent(token);
        result.emailSent = emailSent;
      }
    }

    return ok_(result);
  },

  resetPassword: function (payload) {
    var token = String(payload.token || '').trim();
    var password = String(payload.password || '');

    if (!token) {
      return fail_('invalid_token', 'O link de redefinição é inválido ou expirou.');
    }
    var passwordIssue = passwordError_(password);
    if (passwordIssue) {
      return fail_(passwordIssue.code, passwordIssue.message);
    }

    return withLock_(function () {
      var reset = findResetByTokenHash_(sha256Hex_(token));
      if (!reset) {
        return fail_('invalid_token', 'O link de redefinição é inválido ou expirou.');
      }
      if (reset.usedAt) {
        return fail_('token_used', 'Este link de redefinição já foi utilizado.');
      }
      if (isExpiredIso_(reset.expiresAt)) {
        return fail_('token_expired', 'Este link de redefinição expirou. Solicite um novo.');
      }

      var user = findUserById_(reset.userId);
      if (!user) {
        return fail_('invalid_token', 'O link de redefinição é inválido ou expirou.');
      }

      var now = nowIso_();
      user.passwordHash = hashPassword_(password, makeSalt_(), APP_DEFAULTS.hashIterations);
      if (!user.provider) user.provider = 'password';
      user.updatedAt = now;
      updateUser_(user);

      markResetUsed_(reset.row);
      deleteSessionsForUser_(user.id);

      return ok_({ email: user.email });
    });
  },

  me: function (payload) {
    var token = String(payload.token || '').trim();
    if (!token) {
      return fail_('session_expired', 'Sua sessão expirou. Entre novamente.');
    }
    var session = findValidSessionByToken_(token);
    if (!session) {
      return fail_('session_expired', 'Sua sessão expirou. Entre novamente.');
    }
    var user = findUserById_(session.userId);
    if (!user || user.status !== 'active') {
      return fail_('session_expired', 'Sua sessão expirou. Entre novamente.');
    }
    return ok_({ user: publicUser_(user) });
  },

  signOut: function (payload) {
    var token = String(payload.token || '').trim();
    if (token) {
      var session = findSessionByTokenHash_(sha256Hex_(token));
      if (session) deleteSessionRow_(session.row);
    }
    return ok_({ signedOut: true });
  },
};

/* ------------------------------ Helpers ----------------------------- */

function publicUser_(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    provider: user.provider || 'password',
    role: roleForUser_(user),
    status: user.status,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
    hasPassword: !!user.passwordHash,
  };
}

function roleForUser_(user) {
  if (!user) return 'member';
  var email = normalizeEmail_(user.email);
  if (email && adminEmails_().indexOf(email) !== -1) return 'admin';
  return user.role === 'admin' ? 'admin' : 'member';
}

/**
 * Valida a sessão e exige papel de administrador.
 * @returns {{user: object, session: object}|{error: object}}
 */
function adminContext_(token) {
  var session = findValidSessionByToken_(token);
  if (!session) {
    return {
      error: fail_('session_expired', 'Sua sessão expirou. Entre novamente.'),
    };
  }
  var user = findUserById_(session.userId);
  if (!user || user.status !== 'active') {
    return {
      error: fail_('session_expired', 'Sua sessão expirou. Entre novamente.'),
    };
  }
  if (roleForUser_(user) !== 'admin') {
    return {
      error: fail_('forbidden', 'Acesso restrito a administradores.'),
    };
  }
  return { user: user, session: session };
}

function countActiveAdmins_() {
  var users = readUsers_();
  var count = 0;
  for (var i = 0; i < users.length; i++) {
    if (users[i].status === 'active' && roleForUser_(users[i]) === 'admin') {
      count++;
    }
  }
  return count;
}

function findValidSessionByToken_(token) {
  var raw = String(token || '').trim();
  if (!raw) return null;
  var session = findSessionByTokenHash_(sha256Hex_(raw));
  if (!session || isExpiredIso_(session.expiresAt)) return null;
  return session;
}

function startSession_(user) {
  purgeExpiredSessions_();
  var token = randomToken_();
  var createdAt = nowIso_();
  var expiresAt = addMinutesIso_(APP_DEFAULTS.sessionTtlMinutes);
  insertSession_({
    tokenHash: sha256Hex_(token),
    userId: user.id,
    createdAt: createdAt,
    expiresAt: expiresAt,
  });
  return ok_({
    token: token,
    expiresAt: expiresAt,
    user: publicUser_(user),
  });
}

function resolveGoogleIdentity_(payload) {
  if (payload && payload.credential) {
    return verifyGoogleCredential_(String(payload.credential));
  }
  var sessionIdentity = activeGoogleIdentity_();
  if (!sessionIdentity) {
    throw authError_(
      'google_unavailable',
      'Não foi possível identificar sua conta Google. Entre com e-mail e senha ou configure GOOGLE_CLIENT_ID / GOOGLE_CLIENT_IDS.'
    );
  }
  return sessionIdentity;
}

/**
 * Identidade Google disponível na sessão do Apps Script.
 * Funciona quando a Web App é publicada para executar como o usuário
 * que acessa e com restrição de acesso a contas Google.
 */
function activeGoogleIdentity_() {
  var email = '';
  try {
    email = Session.getActiveUser().getEmail();
  } catch (_err) {
    email = '';
  }
  email = normalizeEmail_(email);
  if (!email || !isValidEmail_(email)) return null;
  return { email: email, name: '' };
}

/**
 * Valida o ID token (JWT) emitido pelo Google Identity Services.
 * Usa o endpoint tokeninfo, que valida assinatura, emissor e validade.
 */
function verifyGoogleCredential_(credential) {
  var audiences = googleAudiences_();
  if (!audiences.length) {
    throw authError_(
      'google_not_configured',
      'O login com Google ainda não foi configurado. Defina GOOGLE_CLIENT_ID (Web) ou GOOGLE_CLIENT_IDS (Android/iOS) nas propriedades do script.'
    );
  }

  var response = UrlFetchApp.fetch(
    'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential),
    { muteHttpExceptions: true }
  );
  if (response.getResponseCode() !== 200) {
    throw authError_('google_invalid', 'Não foi possível validar sua conta Google.');
  }

  var data;
  try {
    data = JSON.parse(response.getContentText());
  } catch (_err) {
    throw authError_('google_invalid', 'Não foi possível validar sua conta Google.');
  }

  if (audiences.indexOf(String(data.aud || '')) === -1) {
    throw authError_('google_invalid', 'Este token Google não pertence a esta aplicação.');
  }
  if (
    data.iss !== 'accounts.google.com' &&
    data.iss !== 'https://accounts.google.com'
  ) {
    throw authError_('google_invalid', 'Emissor do token Google inválido.');
  }
  if (data.email_verified === false || data.email_verified === 'false') {
    throw authError_('google_invalid', 'O e-mail desta conta Google não foi verificado.');
  }
  if (!data.email || !isValidEmail_(normalizeEmail_(data.email))) {
    throw authError_('google_invalid', 'A conta Google não retornou um e-mail válido.');
  }
  if (!data.exp || Number(data.exp) * 1000 <= Date.now()) {
    throw authError_('google_invalid', 'O token Google expirou. Tente novamente.');
  }

  return {
    email: normalizeEmail_(data.email),
    name: normalizeName_(data.name || ''),
  };
}

function buildResetLink_(token) {
  var customBase = resetLinkBase_();
  if (
    customBase &&
    /^(https?:\/\/|[a-z][a-z0-9+.-]*:\/\/)/i.test(customBase)
  ) {
    return (
      customBase +
      (customBase.indexOf('?') === -1 ? '?' : '&') +
      'token=' +
      encodeURIComponent(token)
    );
  }

  var base = '';
  try {
    base = ScriptApp.getService().getUrl() || '';
  } catch (_err) {
    base = '';
  }
  if (!base) return '';
  return base + '#/reset?token=' + encodeURIComponent(token);
}

function escapeHtml_(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sendResetEmail_(user, link) {
  var name = escapeHtml_(user.name || user.email);
  var app = escapeHtml_(appName_());
  var ttl = APP_DEFAULTS.resetTtlMinutes;

  var html =
    '<div style="background:#f4f4f4;padding:32px 16px;font-family:\'IBM Plex Sans\',Helvetica,Arial,sans-serif;color:#161616;">' +
    '<div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e0e0e0;">' +
    '<div style="height:4px;background:#0f62fe;"></div>' +
    '<div style="padding:32px;">' +
    '<p style="margin:0 0 24px;font-size:12px;letter-spacing:.32px;text-transform:uppercase;color:#525252;">' +
    app +
    ' · Recuperação de acesso</p>' +
    '<h1 style="margin:0 0 16px;font-size:24px;line-height:1.3;font-weight:500;">Redefinir sua senha</h1>' +
    '<p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#393939;">Olá, ' +
    name +
    '. Recebemos um pedido para redefinir a senha da sua conta.</p>' +
    '<a href="' +
    link +
    '" style="display:inline-block;background:#0f62fe;color:#ffffff;text-decoration:none;padding:12px 20px;font-size:14px;">Redefinir senha</a>' +
    '<p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#525252;">O link é válido por ' +
    ttl +
    ' minutos e pode ser usado apenas uma vez.</p>' +
    '<p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:#525252;">Se você não solicitou a alteração, nenhuma ação é necessária.</p>' +
    '</div></div>' +
    '<p style="max-width:520px;margin:16px auto 0;font-size:12px;color:#6f6f6f;text-align:center;">' +
    app +
    '</p></div>';

  var body =
    'Olá, ' +
    (user.name || user.email) +
    '.\n\n' +
    'Recebemos um pedido para redefinir a senha da sua conta no ' +
    appName_() +
    '.\n\n' +
    'Acesse o link abaixo (válido por ' +
    ttl +
    ' minutos):\n' +
    link +
    '\n\n' +
    'Se você não solicitou a alteração, ignore este e-mail.';

  MailApp.sendEmail({
    to: user.email,
    subject: appName_() + ' — redefinição de senha',
    body: body,
    htmlBody: html,
    name: appName_(),
  });
}
