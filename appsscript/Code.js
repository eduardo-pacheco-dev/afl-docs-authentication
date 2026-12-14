/**
 * AFL Engenharia — Autenticação
 * Ponto de entrada da Web App (Google Apps Script / HtmlService).
 *
 * O bundle React é gerado pelo Vite em `appsscript/index.html`
 * (npm run build) e servido por este arquivo.
 */

/**
 * Serve a aplicação React.
 * @param {GoogleAppsScript.Events.DoGet} _event
 * @returns {GoogleAppsScript.HTML.HtmlOutput}
 */
function doGet(e) {
  if (e && e.parameter && String(e.parameter.api || '').toLowerCase() === 'health') {
    return apiJson_(
      ok_({ status: 'ok', app: appName_(), serverTime: nowIso_() }),
      Utilities.getUuid()
    );
  }

  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle(appName_())
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * Executa uma chamada da API capturando erros inesperados, para que o
 * front-end sempre receba um envelope previsível.
 *
 * @param {string} method nome do método em AuthService
 * @param {object} payload
 * @returns {{ok: boolean, data?: *, error?: {code: string, message: string}}}
 */
function runApi_(method, payload) {
  try {
    return AuthService[method](payload || {});
  } catch (err) {
    console.error('[' + method + ']', err);
    return fail_(
      'server_error',
      'Não foi possível concluir a operação agora. Tente novamente em instantes.'
    );
  }
}

/* ------------------------------------------------------------------ */
/* Endpoints expostos ao front-end via google.script.run              */
/* ------------------------------------------------------------------ */

function apiBootstrap() {
  return runApi_('bootstrap');
}

function apiSignUp(payload) {
  return runApi_('signUp', payload);
}

function apiSignIn(payload) {
  return runApi_('signIn', payload);
}

function apiSignInWithGoogle(payload) {
  return runApi_('signInWithGoogle', payload);
}

function apiUpdateProfile(payload) {
  return runApi_('updateProfile', payload);
}

function apiChangePassword(payload) {
  return runApi_('changePassword', payload);
}

function apiListUsers(payload) {
  return runApi_('listUsers', payload);
}

function apiCreateManagedUser(payload) {
  return runApi_('createManagedUser', payload);
}

function apiUpdateManagedUser(payload) {
  return runApi_('updateManagedUser', payload);
}

function apiDeleteManagedUser(payload) {
  return runApi_('deleteManagedUser', payload);
}

function apiRequestPasswordReset(payload) {
  return runApi_('requestPasswordReset', payload);
}

function apiResetPassword(payload) {
  return runApi_('resetPassword', payload);
}

function apiMe(payload) {
  return runApi_('me', payload);
}

function apiSignOut(payload) {
  return runApi_('signOut', payload);
}

/**
 * Utilitário para preparar a planilha manualmente pelo editor do Apps Script.
 * Execute uma vez após publicar, se quiser conferir a estrutura criada.
 */
function setupApp() {
  var spreadsheet = getSpreadsheet_();
  getSheet_('users');
  getSheet_('sessions');
  getSheet_('resets');

  // Exercita os escopos de e-mail e de rede para que a autorização apareça
  // de uma vez, e não na primeira recuperação de senha.
  var mailQuota = 'indisponível';
  try {
    mailQuota = String(MailApp.getRemainingDailyQuota());
  } catch (err) {
    console.error(err);
  }
  try {
    UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo', {
      muteHttpExceptions: true,
    });
  } catch (err) {
    console.error(err);
  }

  var message = [
    'Planilha de autenticação pronta.',
    'ID: ' + spreadsheet.getId(),
    'URL: ' + spreadsheet.getUrl(),
    'Cota diária de e-mails: ' + mailQuota,
    '',
    'Propriedades do script:',
    'SPREADSHEET_ID   = ' + (getProp_('SPREADSHEET_ID') || '(não definido)'),
    'GOOGLE_CLIENT_ID = ' + (googleClientId_() || '(não definido)'),
    'GOOGLE_CLIENT_IDS = ' + (getProp_('GOOGLE_CLIENT_IDS') || '(não definido)'),
    'RESET_LINK_BASE  = ' + (resetLinkBase_() || '(não definido)'),
    'ADMIN_EMAILS     = ' + (getProp_('ADMIN_EMAILS') || '(não definido)'),
    'DEV_MODE         = ' + String(isDevMode_()),
    '',
    'API mobile (POST na URL /exec):',
    '{"action":"signIn","payload":{"email":"...","password":"..."}}',
  ].join('\n');
  console.log(message);
  return message;
}
