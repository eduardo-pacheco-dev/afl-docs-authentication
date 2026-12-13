/**
 * Publica o build no Apps Script e atualiza a implantação de produção.
 *
 * 1. `clasp push` envia os arquivos.
 * 2. `clasp version` cria uma versão imutável.
 * 3. A API do Apps Script aponta a implantação para essa versão.
 *
 * Uso: npm run release
 *
 * O ID da implantação de produção fica em `.deploy.json`. A autenticação usa
 * o mesmo ~/.clasprc.json do clasp.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = process.cwd();
const claspConfig = JSON.parse(
  fs.readFileSync(path.join(root, '.clasp.json'), 'utf8')
);
const deployConfig = JSON.parse(
  fs.readFileSync(path.join(root, '.deploy.json'), 'utf8')
);

const scriptId = claspConfig.scriptId;
const deploymentId = deployConfig.deploymentId;
if (!scriptId || !deploymentId) {
  throw new Error('Defina scriptId (.clasp.json) e deploymentId (.deploy.json).');
}

const run = (args) => {
  console.log('$ npx ' + args.join(' '));
  return execFileSync('npx', args, {
    cwd: root,
    encoding: 'utf8',
    shell: true,
    stdio: ['inherit', 'pipe', 'inherit'],
  });
};

run(['clasp', 'push']);

const description = 'release-' + new Date().toISOString().slice(0, 16) + 'Z';
const versionOutput = run(['clasp', 'version', description]);
process.stdout.write(versionOutput);

const match = versionOutput.match(/version\s+(\d+)/i);
if (!match) {
  throw new Error('Não foi possível identificar o número da versão criada.');
}
const versionNumber = Number(match[1]);
console.log('Versão criada:', versionNumber);

/* ----------------------- Apps Script API auth ---------------------- */

const credPath = path.join(os.homedir(), '.clasprc.json');
const credFile = JSON.parse(fs.readFileSync(credPath, 'utf8'));
const cred = credFile.tokens.default;

async function refreshAccessToken() {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: cred.client_id,
      client_secret: cred.client_secret,
      refresh_token: cred.refresh_token,
      grant_type: 'refresh_token',
    }),
  });
  if (!response.ok) {
    throw new Error('Falha ao renovar o token do clasp (HTTP ' + response.status + ').');
  }
  const data = await response.json();
  cred.access_token = data.access_token;
  credFile.tokens.default = cred;
  fs.writeFileSync(credPath, JSON.stringify(credFile, null, 2));
}

async function api(method, url, body) {
  const request = () =>
    fetch(url, {
      method,
      headers: {
        Authorization: 'Bearer ' + cred.access_token,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

  let response = await request();
  if (response.status === 401) {
    await refreshAccessToken();
    response = await request();
  }
  return response;
}

const url = `https://script.googleapis.com/v1/projects/${scriptId}/deployments/${deploymentId}`;
const response = await api('PUT', url, {
  deploymentConfig: {
    scriptId,
    versionNumber,
    manifestFileName: 'appsscript',
    description,
  },
});

if (!response.ok) {
  throw new Error(
    'Falha ao atualizar a implantação (HTTP ' + response.status + '):\n' +
      (await response.text())
  );
}

const deployment = await response.json();
const webApp = (deployment.entryPoints || []).find(
  (entry) => entry.entryPointType === 'WEB_APP'
);
console.log('Implantação atualizada:', deploymentId);
if (webApp?.webApp?.url) console.log('URL de produção:', webApp.webApp.url);
