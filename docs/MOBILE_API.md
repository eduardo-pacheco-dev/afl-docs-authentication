# API de autenticação para aplicativos mobile

O backend de autenticação roda no Google Apps Script e agora também expõe uma
**API HTTP JSON**, além do `google.script.run` usado pela interface web. O app
mobile (React Native, Expo, Flutter, Android, iOS) autentica por HTTPS, sem
precisar de sessão Google nem de acesso à planilha.

O contrato formal está em [`openapi.yaml`](openapi.yaml) (OpenAPI 3.1) e pode ser
importado em Swagger UI, Postman, Insomnia ou usado para gerar clientes.

```
App mobile ──HTTPS POST──▶ Web App /exec ──▶ AuthService ──▶ Google Sheets
```

## Pré-requisitos no Apps Script

1. `npm run release` (build + push + nova versão + atualiza a implantação de
   produção). Para um projeto novo, siga o primeiro deploy no `README.md`.
2. A Web App deve estar publicada **executando como o proprietário** e com
   acesso **"Qualquer pessoa"** (`ANYONE_ANONYMOUS`, já configurado no
   `appsscript.json`). Com acesso restrito, o Apps Script devolve uma página de
   login HTML e o app mobile recebe `invalid_response`.
3. Execute `setupApp` uma vez para autorizar a planilha e o envio de e-mails.
4. Use a URL `/exec` de uma implantação **versionada**. A URL `/dev` e a
   implantação `@HEAD` exigem login Google e redirecionam chamadas anônimas para
   `accounts.google.com` — o app mobile não consegue autenticar por elas. Se o
   health check devolver HTML de login em vez de JSON, a URL é de teste.

Health check:

```bash
curl -sS "https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec?api=health"
```

```json
{
  "apiVersion": 1,
  "requestId": "…",
  "ok": true,
  "data": { "status": "ok", "app": "AFL Engenharia", "serverTime": "2026-12-13T…" }
}
```

## Protocolo

- `POST` na URL `/exec`
- `Content-Type: application/json`
- Corpo: `{ "action": "...", "payload": { ... } }`
- O payload também pode vir “achatado”:

```json
{ "action": "signIn", "email": "ana@empresa.com", "password": "Senha123" }
```

Toda resposta é **HTTP 200** (limitação do `ContentService`), com um envelope:

```json
{ "apiVersion": 1, "requestId": "uuid", "ok": true, "data": { } }
```

```json
{
  "apiVersion": 1,
  "requestId": "uuid",
  "ok": false,
  "error": { "code": "invalid_credentials", "message": "E-mail ou senha incorretos." }
}
```

Sempre verifique `ok` no corpo, não apenas o status HTTP. `requestId` ajuda no
suporte.

> O Apps Script responde `302` para `script.googleusercontent.com` e entrega o
> resultado no redirecionamento. Deixe o cliente seguir o redirect **trocando
> POST por GET** (padrão do `fetch`, OkHttp e NSURLSession). Não force POST no
> redirect — isso causa `411 Length Required`. Nos exemplos com `curl`, use
> `-d`/`--data-binary` sem `-X POST`.

### Ações

As ações são normalizadas: `signIn`, `sign_in` e `SIGNIN` são equivalentes.

| `action`                | Payload                        | `data`                             |
| ----------------------- | ------------------------------ | ---------------------------------- |
| `bootstrap`             | —                              | configuração pública do servidor   |
| `signUp`                | `name`, `email`, `password`    | `{ token, expiresAt, user }`       |
| `signIn`                | `email`, `password`            | `{ token, expiresAt, user }`       |
| `signInWithGoogle`      | `credential` (ID token Google) | `{ token, expiresAt, user }`       |
| `updateProfile`         | `token`, `name`, `email`       | `{ user }`                         |
| `changePassword`        | `token`, `newPassword`, `currentPassword?` | `{ changed, user }`    |
| `requestPasswordReset`  | `email`                        | `{ delivered: true }`              |
| `resetPassword`         | `token`, `password`            | `{ email }`                        |
| `me`                    | `token`                        | `{ user }`                         |
| `signOut`               | `token`                        | `{ signedOut: true }`              |

Para `me`, `signOut`, `updateProfile` e `changePassword`, envie o token da
sessão em `payload.token`:

```json
{ "action": "me", "payload": { "token": "64-caracteres-hex" } }
```

### Exemplos

Cadastro:

```bash
curl -sS "https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec" \
  -H "Content-Type: application/json" \
  -d '{"action":"signUp","payload":{"name":"Ana Souza","email":"ana@empresa.com","password":"Senha123"}}'
```

Login:

```bash
curl -sS "https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec" \
  -H "Content-Type: application/json" \
  -d '{"action":"signIn","payload":{"email":"ana@empresa.com","password":"Senha123"}}'
```

Sessão atual + logout:

```bash
curl -sS "https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec" -H "Content-Type: application/json" \
  -d '{"action":"me","payload":{"token":"<TOKEN>"}}'

curl -sS "https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec" -H "Content-Type: application/json" \
  -d '{"action":"signOut","payload":{"token":"<TOKEN>"}}'
```

## SDK TypeScript incluído

`mobile/auth-client.ts` é um cliente sem dependências, compatível com React
Native/Expo, que já cuida do envelope, do token e dos erros tipados:

```ts
import * as SecureStore from 'expo-secure-store';
import { AflAuthClient, AflAuthError } from './auth-client';

const auth = new AflAuthClient({
  endpoint: 'https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec',
});

// Ao abrir o app
const savedToken = await SecureStore.getItemAsync('afl.token');
auth.setToken(savedToken);

try {
  const user = await auth.me();
} catch (error) {
  if (error instanceof AflAuthError && error.code === 'session_expired') {
    auth.setToken(null);
    await SecureStore.deleteItemAsync('afl.token');
    // navegar para a tela de login
  }
}

// Login
const session = await auth.signIn({ email, password });
await SecureStore.setItemAsync('afl.token', session.token);

// Perfil
const user = await auth.updateProfile({
  name: 'Ana Souza',
  email: 'ana@empresa.com',
});

// Senha (em contas Google, currentPassword pode ser omitido)
await auth.changePassword({
  currentPassword: 'Senha123',
  newPassword: 'NovaSenha456',
});

// Logout
await auth.signOut();
await SecureStore.deleteItemAsync('afl.token');
```

> Guarde o token em **Keychain (iOS)** / **Keystore (Android)** —
> `expo-secure-store` ou `react-native-keychain`. Não use `AsyncStorage` para
> credenciais. Nunca coloque segredos no app: o Client ID OAuth é público.

## Google Sign-In nativo

O login Google do app **não** usa o Client ID Web. Crie clientes OAuth para cada
plataforma no Google Cloud Console:

| Plataforma | Credencial                              | Configuração obrigatória          |
| ---------- | --------------------------------------- | --------------------------------- |
| Web        | Aplicativo da Web                       | Origens JavaScript autorizadas    |
| Android    | Android                                 | Package name + SHA-1 do keystore  |
| iOS        | iOS                                     | Bundle ID                         |

1. Configure `GOOGLE_CLIENT_ID` com o Client ID **Web** (para a interface web).
2. Configure `GOOGLE_CLIENT_IDS` com os Client IDs **Android e/ou iOS**,
   separados por vírgula.
3. Use o SDK **Google Sign-In** da plataforma, obtenha o `idToken` e envie:

```json
{
  "action": "signInWithGoogle",
  "payload": { "credential": "<ID_TOKEN>" }
}
```

O servidor valida assinatura, `iss`, `exp`, `email_verified` e `aud` contra a
lista `GOOGLE_CLIENT_IDS` + `GOOGLE_CLIENT_ID`. Se a conta não existir, ela é
criada com `provider: "google"`; se já existir com senha, o acesso é vinculado
pelo e-mail verificado.

O campo `hasPassword` do usuário indica se a conta já possui senha. Contas
criadas via Google podem definir a primeira senha com `changePassword`, sem
informar `currentPassword`.

No cliente TS:

```ts
const session = await auth.signInWithGoogle(idToken);
await SecureStore.setItemAsync('afl.token', session.token);
```

## Recuperação de senha com deep link

O e-mail de recuperação aponta para a página web por padrão. Para abrir o app,
defina a propriedade:

| Propriedade        | Exemplo                                  |
| ------------------ | ---------------------------------------- |
| `RESET_LINK_BASE`  | `afldocs://reset` ou `https://app.afldocs.com/reset` |

O servidor anexa `?token=...` (ou `&token=...`) e envia o link. O token é de uso
único, expira em **30 minutos** e invalida todas as sessões após a redefinição.

Android (`AndroidManifest.xml`):

```xml
<intent-filter>
  <action android:name="android.intent.action.VIEW" />
  <category android:name="android.intent.category.DEFAULT" />
  <category android:name="android.intent.category.BROWSABLE" />
  <data android:scheme="afldocs" android:host="reset" />
</intent-filter>
```

iOS (`Info.plist`):

```xml
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLSchemes</key>
    <array><string>afldocs</string></array>
  </dict>
</array>
```

No app, ao receber o link, extraia `token` e chame:

```ts
await auth.resetPassword(token, newPassword);
```

> Se web e mobile coexistirem, prefira **Universal Links/App Links** com uma URL
> `https` em vez de esquema customizado, para que o link funcione nos dois
> ambientes.

## CORS e WebViews

O Apps Script **não permite definir cabeçalhos** e não responde a `OPTIONS`, então
não há suporte a CORS:

- **Apps nativos** (React Native, Expo, Flutter, Kotlin, Swift): sem problema,
  o CORS não se aplica.
- **Capacitor/Ionic**: use `CapacitorHttp` (plugin nativo) ou um proxy próprio.
  `fetch` direto do WebView é bloqueado pelo navegador.
- **SPA no navegador**: use a interface web que já acompanha o projeto (ela fala
  com o servidor via `google.script.run`).

## Códigos de erro

| Código                 | Significado                                              |
| ---------------------- | -------------------------------------------------------- |
| `invalid_request`      | JSON ausente/inválido ou corpo grande demais             |
| `unknown_action`       | `action` não reconhecida                                 |
| `invalid_credentials`  | E-mail ou senha incorretos                               |
| `too_many_attempts`    | Limite de tentativas (8 por 15 min por e-mail)           |
| `invalid_name`         | Nome inválido                                            |
| `invalid_email`        | E-mail inválido                                          |
| `weak_password`        | Senha fora da política (mín. 8, letras + números)        |
| `email_in_use`         | E-mail já cadastrado                                     |
| `account_disabled`     | Conta desativada                                         |
| `session_expired`      | Token ausente, inválido ou expirado                      |
| `invalid_password`     | Senha atual incorreta                                    |
| `email_locked_google`  | E-mail de conta Google não pode ser alterado             |
| `invalid_token`        | Link de redefinição inválido                             |
| `token_expired`        | Link de redefinição expirado                             |
| `token_used`           | Link de redefinição já utilizado                         |
| `google_not_configured`| Nenhum Client ID configurado                             |
| `google_invalid`       | ID token Google inválido ou de outra aplicação           |
| `google_unavailable`   | Não foi possível identificar a conta Google              |
| `server_error`         | Falha inesperada no servidor                             |
| `network_error`        | Falha de rede no cliente (gerado pelo SDK)               |
| `invalid_response`     | Resposta não-JSON (normalmente acesso restrito na Web App)|

## Segurança e limites

- Tokens de sessão duram **7 dias**; guarde-os com segurança e trate
  `session_expired` levando o usuário ao login.
- Alterar a senha mantém a sessão atual e encerra as demais sessões da conta.
- Contas criadas via Google não podem alterar o e-mail pela API
  (`email_locked_google`); o e-mail é gerenciado pela conta Google.
- A API é pública (como qualquer endpoint de login). A proteção vem do HTTPS,
  dos hashes de senha, do limite de tentativas e dos tokens.
- O limite de tentativas é por e-mail — o Apps Script não expõe o IP do cliente.
- `DEV_MODE=true` devolve `devToken` na recuperação. **Desative em produção.**
- A Web App executa como o proprietário; por isso o app mobile não precisa de
  acesso à planilha e o Google Sheets permanece privado.
- O `apiVersion` atual é `1`; mudanças serão aditivas. Sempre valide `ok` e
  `error.code` em vez de mensagens.
- O objeto `user` inclui `role` (`admin` ou `member`). A administração de
  usuários (CRUD) está disponível apenas na interface web.

## Checklist de integração

- [ ] Build e `npm run release` feitos (implantação versionada).
- [ ] Web App publicada com acesso "Qualquer pessoa".
- [ ] `setupApp` executado (planilha + autorizações).
- [ ] Health check retornando `ok: true`.
- [ ] `GOOGLE_CLIENT_IDS` configurado se houver login Google nativo.
- [ ] `RESET_LINK_BASE` configurado se houver deep link de recuperação.
- [ ] Token salvo em Keychain/Keystore.
- [ ] `DEV_MODE` desativado em produção.
