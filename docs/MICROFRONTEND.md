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

## URL

O padrão está em `src/config/microfrontend.ts`:

```
https://script.google.com/macros/s/AKfycbxYxKBazlq2gAa69m9bZREDHBjHTBWHMIGD3IaL-eVr12y5aelfk1SVgYdbosDAZ_Q/exec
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

A URL é uma implantação Apps Script (`/macros/s/...`). O iframe usa a sessão
Google do navegador:

- se a implantação não estiver com acesso **"Qualquer pessoa"**, o usuário
  precisa estar logado e o iframe pode cair na tela de login do Google;
- navegadores com bloqueio rígido de cookies de terceiros podem impedir a
  sessão dentro do iframe;
- confira as configurações **Executar como** e **Quem tem acesso** da
  implantação.

### 3. HTTPS

A URL precisa ser `https://` (a padrão já é).

## Abas internas

A barra abaixo do header mantém uma aba fixa **Plataforma** e cria novas abas
quando o microfrontend solicita. Cada aba tem seu próprio `iframe`; abas
inativas ficam ocultas, preservando o estado da página.

URLs de implantação de domínio (`/a/macros/<dominio>/s/<id>/...`) são convertidas
para a URL genérica do mesmo deployment (`/macros/s/<id>/...`) antes de carregar
no iframe. O acesso continua definido pela implantação (`DOMAIN`), mas a URL
genérica tende a preservar melhor a sessão Google no iframe.

O shell adiciona **`afl_shell=1`** à URL de cada iframe. O app remoto deve usar
esse parâmetro (ou `window.__AFL_SHELL_EMBED__`, injetado pelo backend) para
ativar a interceptação; fora do shell, mantenha o comportamento normal de links.

### Contrato `postMessage`

O app remoto pode pedir a abertura de uma aba enviando para os ancestrais:

```js
window.parent.postMessage(
  {
    type: 'afl:shell:navigate',
    url: 'https://script.google.com/macros/s/.../exec?page=...',
    title: 'Relatórios',
  },
  '*'
);
```

O shell valida a origem (`script.google.com` ou `*.googleusercontent.com`) e a
URL: precisa ser `https`, no host `script.google.com` e em uma implantação
Apps Script (`/macros/s/...` ou `/a/macros/...`). URLs fora desse escopo são
ignoradas.

### Snippet para a aplicação remota

Adicione no HTML da aplicação remota (o conteúdo carregado no iframe). O
exemplo intercepta links canônicos do Apps Script e envia a mensagem para todos
os ancestrais — necessário porque o Apps Script adiciona iframes intermediários:

```html
<script>
  (function () {
    var SHELL_MESSAGE = 'afl:shell:navigate';
    var APP_PREFIXES = ['/macros/s/', '/a/macros/'];
    var SHELL_PARAM = 'afl_shell';

    function isShellMode() {
      if (window.__AFL_SHELL_EMBED__ === true) return true;
      try {
        return new URLSearchParams(location.search).get(SHELL_PARAM) === '1';
      } catch (err) {
        return false;
      }
    }

    function notifyShell(url, title) {
      var message = { type: SHELL_MESSAGE, url: url, title: title };
      var win = window;
      var visited = [];
      for (var depth = 0; depth < 8; depth++) {
        if (!win.parent || win.parent === win) break;
        win = win.parent;
        if (visited.indexOf(win) !== -1) break;
        visited.push(win);
        try {
          win.postMessage(message, '*');
        } catch (err) {
          /* ignora ancestrais inacessíveis */
        }
      }
    }

    document.addEventListener(
      'click',
      function (event) {
        if (!isShellMode()) return;

        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }

        var el = event.target;
        while (el && el !== document && el.tagName !== 'A') {
          el = el.parentElement;
        }
        if (!el || el.tagName !== 'A' || el.target === '_blank') return;

        var href = el.getAttribute('href');
        if (!href || href.charAt(0) === '#' || /^javascript:/i.test(href)) {
          return;
        }

        var url = new URL(el.href, location.href);
        if (url.origin !== 'https://script.google.com') return;

        var inApp = APP_PREFIXES.some(function (prefix) {
          return url.pathname.indexOf(prefix) === 0;
        });
        if (!inApp) return;

        event.preventDefault();
        var title = (
          el.getAttribute('data-shell-title') ||
          el.textContent ||
          'Nova aba'
        ).trim();
        notifyShell(url.href, title);
      },
      true
    );
  })();
</script>
```

Se o app remoto já controla a navegação (SPA), chame `notifyShell` diretamente
no roteador, sem depender do clique em `<a>`.

> O shell abre apenas URLs sob o caminho da plataforma. Para liberar outro
> domínio, ajuste `resolveMicrofrontendUrl` em `src/config/microfrontend.ts`.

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
2. Verifique se o usuário está logado no Google conforme o acesso configurado na
   implantação.
3. Teste em uma janela normal (não anônima) e verifique cookies de terceiros.
4. Copie a URL do microfrontend e abra diretamente em uma nova aba do navegador
   para validar o acesso.
5. Inspecione o console do navegador para mensagens de `frame-ancestors` ou
   `X-Frame-Options`.
