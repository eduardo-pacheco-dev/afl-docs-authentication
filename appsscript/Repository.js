/**
 * Persistência em Google Sheets.
 *
 * Estrutura da planilha (criada automaticamente na primeira execução):
 *   Users           — contas locais e contas Google vinculadas
 *   Sessions        — tokens de sessão (armazenados como hash)
 *   PasswordResets  — tokens de recuperação (armazenados como hash)
 *
 * O ID da planilha fica em Script Properties (SPREADSHEET_ID).
 */

var SHEETS = {
  users: {
    name: 'Users',
    columns: [
      'id',
      'name',
      'email',
      'password_hash',
      'provider',
      'status',
      'created_at',
      'updated_at',
      'last_login_at',
      'role',
    ],
  },
  sessions: {
    name: 'Sessions',
    columns: ['token_hash', 'user_id', 'created_at', 'expires_at'],
  },
  resets: {
    name: 'PasswordResets',
    columns: ['token_hash', 'user_id', 'created_at', 'expires_at', 'used_at'],
  },
};

var SPREADSHEET_CACHE_ = null;

/**
 * Abre a planilha configurada ou cria uma nova e guarda o ID.
 * @returns {GoogleAppsScript.Spreadsheet.Spreadsheet}
 */
function getSpreadsheet_() {
  if (SPREADSHEET_CACHE_) return SPREADSHEET_CACHE_;

  var id = getProp_('SPREADSHEET_ID');
  if (id) {
    try {
      SPREADSHEET_CACHE_ = SpreadsheetApp.openById(id);
      return SPREADSHEET_CACHE_;
    } catch (err) {
      console.error('Planilha configurada não encontrada; criando uma nova.', err);
    }
  }

  var spreadsheet = SpreadsheetApp.create(appName_() + ' — Autenticação');
  var firstSheet = spreadsheet.getSheets()[0];
  firstSheet.setName(SHEETS.users.name);
  setProp_('SPREADSHEET_ID', spreadsheet.getId());
  SPREADSHEET_CACHE_ = spreadsheet;
  console.log('Planilha criada: ' + spreadsheet.getUrl());
  return spreadsheet;
}

/**
 * @param {'users'|'sessions'|'resets'} key
 */
function getSheet_(key) {
  var definition = SHEETS[key];
  var spreadsheet = getSpreadsheet_();
  var sheet = spreadsheet.getSheetByName(definition.name);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(definition.name);
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, definition.columns.length).setValues([definition.columns]);
    sheet.getRange(1, 1, 1, definition.columns.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    return sheet;
  }

  // Migração aditiva: adiciona colunas novas ao final sem perder dados.
  var lastColumn = sheet.getLastColumn();
  var headers =
    lastColumn > 0
      ? sheet.getRange(1, 1, 1, lastColumn).getValues()[0]
      : [];
  var missing = [];
  for (var i = 0; i < definition.columns.length; i++) {
    if (headers.indexOf(definition.columns[i]) === -1) {
      missing.push(definition.columns[i]);
    }
  }
  if (missing.length) {
    var startColumn = Math.max(lastColumn, 0) + 1;
    sheet
      .getRange(1, startColumn, 1, missing.length)
      .setValues([missing])
      .setFontWeight('bold');
  }

  return sheet;
}

/* ------------------------------- Users ------------------------------ */

function rowToUser_(row, rowIndex) {
  return {
    row: rowIndex,
    id: String(row[0] || ''),
    name: String(row[1] || ''),
    email: String(row[2] || ''),
    passwordHash: String(row[3] || ''),
    provider: String(row[4] || 'password'),
    status: String(row[5] || 'active'),
    createdAt: toIso_(row[6]),
    updatedAt: toIso_(row[7]),
    lastLoginAt: row[8] ? toIso_(row[8]) : null,
    role: String(row[9] || 'member'),
  };
}

function readUsers_() {
  var sheet = getSheet_('users');
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var values = sheet
    .getRange(2, 1, lastRow - 1, SHEETS.users.columns.length)
    .getValues();
  var users = [];
  for (var i = 0; i < values.length; i++) {
    if (!values[i][0]) continue;
    users.push(rowToUser_(values[i], i + 2));
  }
  return users;
}

function findUserByEmail_(email) {
  var normalized = normalizeEmail_(email);
  var users = readUsers_();
  for (var i = 0; i < users.length; i++) {
    if (normalizeEmail_(users[i].email) === normalized) return users[i];
  }
  return null;
}

function findUserById_(id) {
  if (!id) return null;
  var users = readUsers_();
  for (var i = 0; i < users.length; i++) {
    if (users[i].id === id) return users[i];
  }
  return null;
}

function insertUser_(user) {
  var sheet = getSheet_('users');
  sheet.appendRow([
    user.id,
    user.name,
    user.email,
    user.passwordHash,
    user.provider,
    user.status,
    user.createdAt,
    user.updatedAt,
    user.lastLoginAt || '',
    user.role || 'member',
  ]);
  return user;
}

function updateUser_(user) {
  var sheet = getSheet_('users');
  sheet.getRange(user.row, 1, 1, SHEETS.users.columns.length).setValues([
    [
      user.id,
      user.name,
      user.email,
      user.passwordHash,
      user.provider,
      user.status,
      user.createdAt,
      user.updatedAt,
      user.lastLoginAt || '',
      user.role || 'member',
    ],
  ]);
  return user;
}

function deleteUserById_(userId) {
  var user = findUserById_(userId);
  if (!user || !user.row) return false;
  getSheet_('users').deleteRow(user.row);
  return true;
}

/* ----------------------------- Sessions ----------------------------- */

function insertSession_(session) {
  getSheet_('sessions').appendRow([
    session.tokenHash,
    session.userId,
    session.createdAt,
    session.expiresAt,
  ]);
}

function findSessionByTokenHash_(tokenHash) {
  var sheet = getSheet_('sessions');
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  var values = sheet
    .getRange(2, 1, lastRow - 1, SHEETS.sessions.columns.length)
    .getValues();
  for (var i = values.length - 1; i >= 0; i--) {
    if (String(values[i][0]) !== tokenHash) continue;
    return {
      row: i + 2,
      tokenHash: String(values[i][0]),
      userId: String(values[i][1]),
      createdAt: toIso_(values[i][2]),
      expiresAt: toIso_(values[i][3]),
    };
  }
  return null;
}

function deleteRows_(sheetKey, rowNumbers) {
  if (!rowNumbers.length) return;
  var sheet = getSheet_(sheetKey);
  var sorted = rowNumbers.slice().sort(function (a, b) {
    return b - a;
  });
  for (var i = 0; i < sorted.length; i++) {
    sheet.deleteRow(sorted[i]);
  }
}

function deleteSessionRow_(rowNumber) {
  getSheet_('sessions').deleteRow(rowNumber);
}

function deleteSessionsForUser_(userId) {
  var sheet = getSheet_('sessions');
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  var values = sheet
    .getRange(2, 1, lastRow - 1, SHEETS.sessions.columns.length)
    .getValues();
  var rowsToDelete = [];
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][1]) === userId) rowsToDelete.push(i + 2);
  }
  deleteRows_('sessions', rowsToDelete);
}

/**
 * Remove as sessões do usuário, preservando a sessão atual.
 */
function deleteOtherSessionsForUser_(userId, keepTokenHash) {
  var sheet = getSheet_('sessions');
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  var values = sheet
    .getRange(2, 1, lastRow - 1, SHEETS.sessions.columns.length)
    .getValues();
  var rowsToDelete = [];
  for (var i = 0; i < values.length; i++) {
    var sameUser = String(values[i][1]) === userId;
    var isCurrent = String(values[i][0]) === keepTokenHash;
    if (sameUser && !isCurrent) rowsToDelete.push(i + 2);
  }
  deleteRows_('sessions', rowsToDelete);
}

function purgeExpiredSessions_() {
  var sheet = getSheet_('sessions');
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  var values = sheet
    .getRange(2, 1, lastRow - 1, SHEETS.sessions.columns.length)
    .getValues();
  var rowsToDelete = [];
  for (var i = 0; i < values.length; i++) {
    if (isExpiredIso_(toIso_(values[i][3]))) rowsToDelete.push(i + 2);
  }
  deleteRows_('sessions', rowsToDelete);
}

/* -------------------------- Password resets ------------------------- */

function insertReset_(reset) {
  getSheet_('resets').appendRow([
    reset.tokenHash,
    reset.userId,
    reset.createdAt,
    reset.expiresAt,
    reset.usedAt || '',
  ]);
}

function findResetByTokenHash_(tokenHash) {
  var sheet = getSheet_('resets');
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  var values = sheet
    .getRange(2, 1, lastRow - 1, SHEETS.resets.columns.length)
    .getValues();
  for (var i = values.length - 1; i >= 0; i--) {
    if (String(values[i][0]) !== tokenHash) continue;
    return {
      row: i + 2,
      tokenHash: String(values[i][0]),
      userId: String(values[i][1]),
      createdAt: toIso_(values[i][2]),
      expiresAt: toIso_(values[i][3]),
      usedAt: values[i][4] ? toIso_(values[i][4]) : null,
    };
  }
  return null;
}

function markResetUsed_(rowNumber) {
  var sheet = getSheet_('resets');
  var lastColumn = SHEETS.resets.columns.length;
  sheet.getRange(rowNumber, lastColumn).setValue(nowIso_());
}

function deleteResetsForUser_(userId) {
  var sheet = getSheet_('resets');
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  var values = sheet
    .getRange(2, 1, lastRow - 1, SHEETS.resets.columns.length)
    .getValues();
  var rowsToDelete = [];
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][1]) === userId) rowsToDelete.push(i + 2);
  }
  deleteRows_('resets', rowsToDelete);
}
