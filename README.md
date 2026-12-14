# AFL Engenharia — Autenticação

Aplicação de autenticação para a **AFL Engenharia**: cadastro, login, recuperação e
redefinição de senha, **edição de perfil** (nome, sobrenome e e-mail),
**alteração de senha**, **gerenciamento de usuários** por administradores e
**SSO com Google**. A interface usa **React +
IBM Carbon Design System** com a fonte **IBM Plex**, e o backend é uma
**Web App do Google Apps Script** com persistência em **Google Sheets**.

O build gera um único `appsscript/index.html` (JS, CSS e fontes embutidos), que
é servido pelo `HtmlService`. Assim, a mesma base atende desenvolvimento local e
produção no Google Apps Script.

Além da interface web, o backend expõe uma **API HTTP JSON** para aplicativos
mobile (`doPost` na URL `/exec`). O contrato, os exemplos e o SDK TypeScript
estão em [`docs/MOBILE_API.md`](docs/MOBILE_API.md).

## Stack

| Camada        | Tecnologia                                                     |
| ------------- | -------------------------------------------------------------- |
| UI            | React 19, TypeScript, React Router (`HashRouter`)               |
| Design system | `@carbon/react` (Carbon v11), IBM Plex Sans/Mono auto-hospedada |
| Build         | Vite 7 + `vite-plugin-singlefile`                               |
| Backend       | Google Apps Script (V8, `HtmlService`, `google.script.run`)     |
| Persistência  | Google Sheets (planilha criada automaticamente)                 |
| SSO           | Google Identity Services (ID token) + sessão do Apps Script     |

## Estrutura

```
.
├─ index.html               # template do Vite (não vai para o Apps Script)
├─ src/
│  ├─ pages/                # Main, SignIn, SignUp, Recovery, Reset, Profile, Users, Terms, Privacy
│  ├─ components/           # AuthLayout, header, alertas, botão Google
│  ├─ config/               # URL do microfrontend principal
│  ├─ auth/AuthProvider.tsx # sessão, login/logout, restauração de token
│  ├─ lib/                  # cliente da API, tipagens, validações, mock
│  ├─ styles/               # Carbon + layout + fontes
│  └─ fonts/                # IBM Plex (woff2, Latin1) + licença OFL
├─ appsscript/              # enviado pelo clasp
│  ├─ Code.js               # doGet, endpoints api*, setupApp
│  ├─ Api.js                # API HTTP JSON (doPost) para apps mobile
│  ├─ AuthService.js        # regras de negócio
│  ├─ Repository.js         # acesso à planilha
│  ├─ Security.js           # hash, tokens, validação, throttle
│  ├─ Config.js             # propriedades e utilitários
│  ├─ appsscript.json       # manifesto, escopos e configuração da Web App
│  └─ index.html            # GERADO pelo build (ignorado no git)
├─ mobile/auth-client.ts    # SDK TypeScript sem dependências (React Native/Expo)
├─ scripts/release.mjs      # push + nova versão + atualização da implantação
├─ docs/MOBILE_API.md       # contrato da API, SSO nativo, deep links, CORS
├─ docs/MICROFRONTEND.md    # iframe principal, requisitos e diagnóstico
├─ docs/openapi.yaml        # especificação OpenAPI 3.1 da API
├─ .env.example             # exemplo de VITE_MAIN_MICROFRONTEND_URL
├─ .clasp.json              # rootDir = appsscript
├─ .deploy.json             # ID da implantação de produção
└─ package.json
```

## Desenvolvimento local

```bash
npm install
npm run dev
```

Fora do Apps Script não existe `google.script.run`, então o app ativa
automaticamente um backend simulado (`src/lib/mock.ts`) apoiado em
`localStorage`. Nesse modo:

- cadastro, login, recuperação e redefinição funcionam de ponta a ponta;
- o botão **Continuar com Google** simula uma conta Google;
- a recuperação de senha mostra um link direto, já que não há envio de e-mail.

Os dados do mock ficam apenas no navegador e não entram na planilha. Para
recomeçar do zero, apague a chave `afl-docs-auth.mock.v1` do `localStorage`.

## Página principal (microfrontend)

Após o login, a rota **`/inicio`** carrega a plataforma em um `iframe`, mantendo
o header do shell com perfil, administração e logout. A plataforma abre em abas
internas e o app remoto pode solicitar novas abas via `postMessage`. URLs de
domínio são normalizadas para a URL genérica do deployment antes de carregar no
iframe, preservando o acesso `DOMAIN`.

A URL padrão está em `src/config/microfrontend.ts` e pode ser trocada no build:

```bash
VITE_MAIN_MICROFRONTEND_URL="https://..." npm run release
```

A aplicação remota precisa permitir ser embutida
(`XFrameOptionsMode.ALLOWALL`); conforme o acesso configurado na implantação, o
iframe pode exigir sessão Google. Requisitos, isolamento e diagnóstico estão em
[`docs/MICROFRONTEND.md`](docs/MICROFRONTEND.md).

## Build e publicação

```bash
npm install
npx clasp login
npm run release
```

O `release` executa typecheck + build, faz `clasp push`, cria uma **versão
imutável** e aponta a implantação de produção registrada em `.deploy.json` para
essa versão.

Em um projeto novo:

1. Execute **`setupApp`** uma vez no editor do Apps Script. Isso cria a planilha,
   as abas e solicita as autorizações (Sheets, MailApp e UrlFetchApp).
2. **Implantar → Nova implantação → App da Web**:
   - Executar como: **Eu** (`USER_DEPLOYING`)
   - Quem tem acesso: **Qualquer pessoa** (a autenticação é da aplicação)
3. Copie o ID da implantação da URL `/exec` para o `.deploy.json`:

```json
{ "deploymentId": "AKfycb..." }
```

4. Rode `npm run release`.

> **Importante para o app mobile:** use a URL `/exec` de uma implantação
> **versionada** (criada em "Nova implantação" ou pelo `npm run release`).
> A implantação de teste (`@HEAD` ou URL `/dev`) exige login Google e
> redireciona chamadas anônimas para `accounts.google.com`, então o app não
> consegue autenticar. Se o `curl` do health check devolver HTML de login, a URL
> é de teste ou o acesso não está como "Qualquer pessoa".

Para enviar apenas ao editor, sem publicar: `npm run push`.

> O `appsscript/index.html` é gerado e ignorado pelo git. Rode o build antes de
> `clasp push` (os scripts `push` e `release` já fazem isso).

## Propriedades do script

Configurações do projeto → **Propriedades do script**:

| Propriedade        | Obrigatória | Descrição                                                                 |
| ------------------ | ----------- | ------------------------------------------------------------------------- |
| `SPREADSHEET_ID`   | não         | ID da planilha. Se ausente, uma nova é criada no primeiro acesso.         |
| `GOOGLE_CLIENT_ID` | para SSO web| Client ID OAuth **Web** usado pelo Google Identity Services.              |
| `GOOGLE_CLIENT_IDS`| para SSO app| Client IDs OAuth **Android/iOS**, separados por vírgula.                  |
| `RESET_LINK_BASE`  | não         | Base do link de recuperação (ex.: `afldocs://reset`) para deep link.      |
| `ADMIN_EMAILS`     | para admin  | E-mails de administradores, separados por vírgula (bootstrap do papel).   |
| `DEV_MODE`         | não         | `true` devolve `devToken` na recuperação de senha. **Nunca use em produção.** |
| `APP_NAME`         | não         | Nome exibido na interface (padrão: `AFL Engenharia`).                     |

## SSO com Google

### Modo recomendado — Google Identity Services

1. No Google Cloud Console, selecione/crie um projeto e configure a **tela de
   consentimento OAuth**.
2. Crie uma credencial **ID do cliente OAuth → Aplicativo da Web**.
3. Em **Origens JavaScript autorizadas**, adicione:
   - `https://script.google.com`
   - a origem `https://<subdomínio>.googleusercontent.com` exibida no app
     publicado (veja em DevTools → Console ou na mensagem de erro do Google)
   - `http://localhost:5173` se for testar o fluxo real em desenvolvimento
4. Copie o **Client ID** para a propriedade `GOOGLE_CLIENT_ID`.
5. Publique uma nova versão.

O botão oficial do Google é renderizado na tela. O ID token (JWT) é validado no
servidor contra `https://oauth2.googleapis.com/tokeninfo` (assinatura, `aud`,
`iss`, `exp` e `email_verified`). Não é necessário client secret.

Para **apps nativos**, crie também clientes OAuth Android (package + SHA-1) e/ou
iOS (bundle ID), informe-os em `GOOGLE_CLIENT_IDS` e envie o `idToken` do SDK
Google Sign-In para `signInWithGoogle`. Detalhes em
[`docs/MOBILE_API.md`](docs/MOBILE_API.md).

### Modo alternativo — sessão do Apps Script

Sem `GOOGLE_CLIENT_ID`, o botão usa `Session.getActiveUser().getEmail()`. Para
isso a Web App precisa ser implantada **executando como o usuário que acessa** e
com acesso restrito a contas Google (`ANYONE`, `DOMAIN` ou `MYSELF`). Nesse
modo, porém, as gravações na planilha acontecem com a conta do visitante — ele
precisa ter permissão de edição na planilha. Por isso o modo GIS é o recomendado
para o cenário "executar como o proprietário".

O manifesto em `appsscript/appsscript.json` já vem com
`executeAs: USER_DEPLOYING` e `access: ANYONE_ANONYMOUS`. Ajuste se necessário.

## Persistência (Google Sheets)

A planilha (`SPREADSHEET_ID`) é criada automaticamente com três abas:

**Users**

| Coluna          | Conteúdo                                      |
| --------------- | --------------------------------------------- |
| `id`            | UUID da conta                                 |
| `name`          | Nome completo                                 |
| `email`         | E-mail normalizado (minúsculas)               |
| `password_hash` | `sha256x<iterações>$<salt>$<base64>` ou vazio |
| `provider`      | `password` ou `google`                        |
| `status`        | `active`                                      |
| `created_at`    | ISO 8601                                      |
| `updated_at`    | ISO 8601                                      |
| `last_login_at` | ISO 8601                                      |
| `role`          | `admin` ou `member` (migrado automaticamente) |

**Sessions**: `token_hash`, `user_id`, `created_at`, `expires_at`

**PasswordResets**: `token_hash`, `user_id`, `created_at`, `expires_at`, `used_at`

> Trate a planilha como dado sensível: ela contém e-mails e hashes de senha. Não
> compartilhe com "qualquer pessoa com o link". O acesso deve ficar restrito ao
> proprietário e a administradores de confiança.

## Fluxos

- **Cadastro**: valida nome/e-mail/senha, garante e-mail único, cria o usuário e
  abre sessão.
- **Login**: limite de 8 tentativas por e-mail a cada 15 minutos, comparação de
  hash em tempo constante e sessão de 7 dias.
- **Recuperação**: resposta sempre genérica (não revela se o e-mail existe),
  token de 30 minutos enviado por e-mail e armazenado apenas como hash.
- **Redefinição**: valida o token, grava a nova senha e invalida **todas** as
  sessões da conta.
- **Google**: valida o ID token; cria a conta se não existir ou vincula pelo
  e-mail verificado.
- **Sessão**: token aleatório de 64 caracteres hex, persistido como hash. O
  cliente guarda o token em `localStorage` (lembrar) ou `sessionStorage`.

## Administração de usuários

Usuários com papel `admin` veem o item **Usuários** no menu da conta. Para
habilitar o primeiro administrador, defina `ADMIN_EMAILS` com o e-mail da sua
conta (separados por vírgula para vários) nas propriedades do script e recarregue
o app. O papel é recalculado no `me` e a coluna `role` é criada automaticamente
na planilha.

Na tela **Usuários** é possível:

- buscar por nome ou e-mail;
- criar uma conta com nome, sobrenome, e-mail, senha inicial e papel;
- editar nome, e-mail, papel e status;
- excluir a conta.

Proteções aplicadas no servidor:

- você não pode excluir a própria conta;
- não é possível remover ou desativar o último administrador ativo;
- o e-mail de contas Google não é editável por aqui;
- desativar ou excluir uma conta encerra todas as sessões dela.

A exclusão é definitiva (remove a linha da planilha). O CRUD administrativo está
disponível apenas na interface web, via `google.script.run`.

## API do servidor

Todas as chamadas usam `google.script.run` e retornam
`{ ok: true, data }` ou `{ ok: false, error: { code, message } }`.

| Função                    | Payload              | Retorno                          |
| ------------------------- | -------------------- | -------------------------------- |
| `apiBootstrap`            | —                    | `appName`, `googleClientId`, `devMode`, `googleSessionAvailable` |
| `apiSignUp`               | `{ name, email, password }` | `{ token, expiresAt, user }` |
| `apiSignIn`               | `{ email, password }`| `{ token, expiresAt, user }`     |
| `apiSignInWithGoogle`     | `{ credential? }`    | `{ token, expiresAt, user }`     |
| `apiUpdateProfile`        | `{ token, name, email }` | `{ user }`                   |
| `apiChangePassword`       | `{ token, currentPassword?, newPassword }` | `{ changed, user }` |
| `apiRequestPasswordReset` | `{ email }`          | `{ delivered }` (+ campos dev)   |
| `apiResetPassword`        | `{ token, password }`| `{ email }`                      |
| `apiMe`                   | `{ token }`          | `{ user }`                       |
| `apiSignOut`              | `{ token }`          | `{ signedOut }`                  |
| `apiListUsers`            | `{ token }`          | `{ users }` (somente admin)      |
| `apiCreateManagedUser`    | `{ token, name, email, password, role }` | `{ user }`      |
| `apiUpdateManagedUser`    | `{ token, userId, name, email, role, status }` | `{ user }` |
| `apiDeleteManagedUser`    | `{ token, userId }`  | `{ deleted }`                    |

Para o app mobile, as mesmas operações estão disponíveis via `doPost` em JSON
(`action` + `payload`), com o mesmo envelope — veja
[`docs/MOBILE_API.md`](docs/MOBILE_API.md).

## API HTTP (app mobile)

A mesma URL `/exec` aceita requisições `POST` em JSON para apps externos:

```bash
curl -sS "https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec" \
  -H "Content-Type: application/json" \
  -d '{"action":"signIn","payload":{"email":"ana@empresa.com","password":"Senha123"}}'
```

- A resposta é sempre HTTP 200 com `{ apiVersion, requestId, ok, data|error }`.
- Para `me`/`signOut`, envie o token em `payload.token`.
- A Web App precisa estar publicada com acesso **"Qualquer pessoa"**.
- Apps nativos não têm restrição de CORS; WebViews (Capacitor/Ionic) precisam de
  `CapacitorHttp` ou um proxy.
- O SDK TypeScript está em [`mobile/auth-client.ts`](mobile/auth-client.ts) e o
  contrato completo (ações, erros, Google Sign-In nativo e deep links) em
  [`docs/MOBILE_API.md`](docs/MOBILE_API.md).
- O contrato formal está em [`docs/openapi.yaml`](docs/openapi.yaml)
  (OpenAPI 3.1). Valide com
  `npx @redocly/cli lint docs/openapi.yaml` ou importe em Swagger UI/Postman.

## Segurança e limitações

- Alterar a senha mantém a sessão atual e encerra as demais sessões da conta.
- Contas criadas via Google não podem alterar o e-mail (`email_locked_google`).
- O Apps Script não oferece PBKDF2/Argon2/bcrypt. A senha usa **SHA-256 iterado
  (600 rodadas) com salt aleatório por usuário**. É um compromisso razoável para
  este volume, mas um backend dedicado permitiria Argon2id.
- Tokens de sessão e de recuperação são armazenados **como hash**.
- `LockService` serializa escritas; leituras concorrentes podem ocorrer.
- O cadastro **não envia e-mail de verificação**. Se isso for requisito, reutilize
  o fluxo de token da recuperação.
- O limite de tentativas é por e-mail (o Apps Script não expõe o IP do cliente).
- A recuperação usa `MailApp`; a conta que executa a Web App precisa de
  Gmail/Google Workspace e cota de e-mails disponível.
- `DEV_MODE` expõe o token de recuperação na resposta. Use apenas localmente.
- A planilha tem limites de células e concorrência. Para alto volume, troque o
  `Repository.js` por um backend real mantendo a mesma API.
- Sugestões de evolução: verificação de e-mail, 2FA, papéis/permissões por
  documento, trilha de auditoria e bloqueio administrativo de contas.

## Scripts

| Comando             | O que faz                                        |
| ------------------- | ------------------------------------------------ |
| `npm run dev`       | Vite em `http://localhost:5173` com backend mock |
| `npm run typecheck` | `tsc --noEmit`                                   |
| `npm run build`     | typecheck + bundle em `appsscript/index.html`    |
| `npm run preview`   | serve o build localmente                         |
| `npm run push`      | build + `clasp push` (somente editor)            |
| `npm run release`   | build + push + nova versão + atualiza produção   |

## Créditos

- IBM Carbon Design System — Apache 2.0
- IBM Plex — SIL Open Font License 1.1 (`src/fonts/LICENSE-IBM-Plex.txt`)
- Google Identity Services e Google Apps Script
