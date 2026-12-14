# Microfrontend principal

A rota autenticada **`/inicio`** é a página principal do shell: ela carrega a
plataforma em um `iframe` e mantém o header com nome do usuário, avatar, menu de
perfil, administração e logout.

```
┌──────────────────────────────────────────────┐
│ AppHeader (shell de autenticação)            │
├──────────────────────────────────────────────┤
│ iframe → plataforma AFL Engenharia           │
│ (cross-origin, sem compartilhamento de token)│
└──────────────────────────────────────────────┘
```

- Após login, cadastro ou SSO, o usuário é direcionado para `/inicio`.
- `/perfil`, `/usuarios` e as telas de autenticação continuam sendo páginas do
  shell.
- O item **Abrir plataforma** no menu da conta abre o microfrontend em uma nova
  aba — útil se o iframe for bloqueado.

## URL

O padrão está em `src/config/microfrontend.ts`:

```
https://script.google.com/a/macros/aflengenharia.com/s/AKfycbyadiTW0lpy0lTVZPL8bYraA6N9TI2I-LnBw8Ekv_BksbwVBg-vuWcr5Lxjg5vdsME/exec
```

Para trocar sem editar código, defina no build:

```bash
VITE_MAIN_MICROFRONTEND_URL="https://..." npm run build
```

O valor é embutido no bundle; é necessário rebuild/release para alterar.

## Requisitos da aplicação remota

### 1. Permitir ser embutida

Web Apps do Google Apps Script enviam `X-Frame-Options: SAMEORIGIN` por padrão,
o que bloqueia o iframe. No `doGet` da aplicação remota, use:

```js
function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
```

Se a aplicação remota usar CSP, `frame-ancestors` também precisa permitir o
domínio do shell.

### 2. Sessão Google / acesso

A URL `/a/macros/aflengenharia.com/...` é uma implantação de domínio. O iframe
usa a sessão Google do navegador; por isso:

- o usuário precisa estar autenticado no Google Workspace da AFL Engenharia;
- navegadores com bloqueio rígido de cookies de terceiros podem impedir a
  sessão dentro do iframe;
- o acesso da implantação precisa permitir os usuários esperados.

### 3. HTTPS

A URL precisa ser `https://` (a padrão já é).

## Isolamento e segurança

O iframe é **cross-origin**. O shell:

- não passa o token de sessão na URL nem no iframe;
- não acessa o DOM da aplicação remota;
- não usa `sandbox`, para preservar o login Google e os recursos do Apps Script;
- valida que a URL é de confiança (configurada no build).

Se a plataforma precisar do usuário autenticado, implemente um contrato
`postMessage` com validação de `event.origin` e `event.source`, enviando apenas
dados públicos (nome, e-mail, papel) — **nunca o token**. Esse bridge não está
habilitado por padrão para não expor dados a um iframe sem contrato.

## Diagnóstico

Se a área do iframe ficar em branco ou mostrar login:

1. Confirme `XFrameOptionsMode.ALLOWALL` na aplicação remota.
2. Verifique se o usuário está logado no domínio `aflengenharia.com`.
3. Teste em uma janela normal (não anônima) e verifique cookies de terceiros.
4. Use **Abrir plataforma** no menu para validar a URL diretamente.
5. Inspecione o console do navegador para mensagens de `frame-ancestors` ou
   `X-Frame-Options`.
