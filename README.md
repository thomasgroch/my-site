# thomasdev.xyz

[![Netlify Status](https://api.netlify.com/api/v1/badges/0e2b53bc-ab0e-4c27-a171-7ecc29f4ca67/deploy-status)](https://app.netlify.com/sites/thomasdeveloper/deploys)

Site pessoal de Thomas Dev. Estático, em português e inglês, sem framework no navegador, e com todas as páginas abaixo de 512KB sem compressão (meta do [512KB Club](https://512kb.club/)).

## Stack

- **[Astro 7](https://astro.build/)** gera o HTML. Nenhuma página carrega framework JavaScript; o único JS de terceiros é o htmx, e só na página de contato.
- **CSS nativo**, sem framework: `src/styles/` com `@layer`, tokens semânticos e `light-dark()`. Tema claro/escuro por `color-scheme`, com a preferência do sistema como padrão (regras em [`docs/convencoes.md`](docs/convencoes.md)).
- **[htmx 4](https://htmx.org/)** envia o formulário de contato e troca a resposta HTML da função no lugar. Sem JavaScript o formulário continua funcionando por redirect.
- **Netlify Functions** (`functions/contact.mjs`, API v2, zero dependências) valida, aplica honeypot e limite por IP e envia a notificação pela API REST do Resend.
- **Rotas**: `/` (com os projetos logo abaixo do texto), `/stack` e `/contato` no menu, mais as páginas de cada projeto em `/projetos/<id>`, mais `/meta`, que documenta o que constrói o site e fica fora da navegação.
- **i18n por prefixo de URL**: `/` é pt-BR e `/en/` inglês. Textos em `src/locales/`, tradutor em `src/i18n/`. A primeira visita segue o idioma do navegador. `/jp/*` redireciona para `/en/*`.

## Onde cada coisa fica

| O quê | Onde |
|---|---|
| Nome, cargo e redes | `src/data/resume.json` (JSON Resume), lido pela coleção `resume` |
| Projetos e stack | um YAML por entrada em `src/content/projects/` e `src/content/stack/` |
| Bio e textos da interface | `src/locales/*.json` |
| Textos do formulário e do e-mail | `src/lib/contact-messages.mjs` (compartilhado com a função) |
| Páginas | `src/pages/[...route].astro` gera cada rota nos dois idiomas; o conteúdo está em `src/components/substances/` |
| Blog (só em inglês) | posts MDX em `src/content/blog/`, páginas em `src/pages/blog/`, feed em `/rss.xml`. `draft: true` publica sem listar: a URL responde com `noindex`, fora da lista, do feed e do sitemap, e só abre com o cookie de `?key=` (`netlify/edge-functions/drafts.js`) |
| Esquemas do conteúdo | `src/content.config.js`: texto sempre em `{ pt, en }`; conteúdo inválido quebra o build |
| Painel de conteúdo | Sveltia CMS em `/admin/` (`public/admin/config.yml`). No site, login com GitHub: posts viram PR com deploy preview dos rascunhos, o resto é commit direto; no `npm run dev`, grava nos arquivos. Configuração em `docs/arquitetura.md` |
| Imagens | `src/assets/<coleção>/<entrada>/`, otimizadas pelo Astro no build |
| Colofão em `/meta` | `src/content/meta.yaml`, com as versões lidas do `package-lock.json` no build |
| Marca | monograma "TD" em `src/components/atoms/Monogram.astro`, `public/favicon.svg`, `public/og.png` |
| Redirects, headers, plugins | `netlify.toml` |
| Textos soltos | `public/humans.txt`, `public/privacy` e `public/random` são servidos como estão |
| Entire (sessões de IA nos commits) | `.entire/` |

## Scripts

```sh
npm run dev      # site em :3000 + funções em :8888 (proxy pelo Vite)
npm run verify   # a pipeline inteira: lint, build, testes e verificações
npm run build    # só gera dist/
npm run preview  # serve dist/ em :3000
npm run narrate  # MP3 dos posts em português (Kokoro local; ver docs/arquitetura.md)
npm run test:e2e # cypress; precisa do dev rodando em outro terminal
```

`verify` é o mesmo comando no seu terminal, no hook de `pre-push` e no build do Netlify. Ele roda, em ordem: `lint`, `build`, `test:unit`, `check:links`, `check:css` e `measure`. Se qualquer etapa falhar, a publicação é cancelada e o deploy anterior continua no ar. Node 22.12 ou superior.

## Testes

Quase tudo roda sem navegador, em Node puro, então o resultado é o mesmo no Mac, no Linux e no build do Netlify:

| Arquivo | O que cobre | Precisa de quê |
|---|---|---|
| `test/i18n.test.js` | tradutor, prefixos de URL, paridade entre idiomas | nada |
| `test/contact.test.js` | função de contato: validação, honeypot, escape, chamadas ao Resend | nada |
| `test/blog.test.js` | ordem, datas, tempo de leitura, séries, sumário e rascunhos (`src/lib/blog.js`) | nada |
| `test/drafts.test.js` | a decisão da Edge Function de rascunhos (`gate`) | nada |
| `test/narration.test.js` | texto narrado e WebVTT (`src/lib/narration.js`) | nada |
| `test/admin.test.js` | o painel (`public/admin/config.yml`) conhece todas as chaves de `src/locales/` | nada |
| `test/lib.test.js` | `fill` e `plural` (`src/lib/text.js`) | nada |
| `test/learner.test.js` | aprendizado da cobrinha (`src/lib/semif/learner.js`) | nada |
| `test/dist.test.js` | o HTML publicado: formulário, idiomas, SEO, imagens, script de redirecionamento | `dist/`, gerado pelo `verify` |
| `cypress/e2e/contact-form.cy.js` | o único caso de navegador de verdade: o htmx trocando a resposta no lugar | servidor de dev no ar |

O Cypress fica fora do `verify` de propósito: ele precisa de um servidor e de um binário de navegador, e nada disso pertence ao caminho de publicação.

## Variáveis de ambiente

Veja `.env.example`. A função de contato usa `RESEND_API_KEY`, `RESEND_FROM` (remetente), `CONTACT_TO` (destino da notificação). O encaminhamento de `*@thomasdev.xyz` (`functions/inbound.mjs`) usa `RESEND_INBOUND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `FORWARD_TO` (padrão `thomas.groch@gmail.com`) e `FORWARD_FROM`. Sem a chave, a função responde sucesso sem enviar nada, o que serve para desenvolvimento e testes.

## Peso

Medido com `npm run measure`, sem compressão, que é como o [512KB Club](https://512kb.club/) conta: HTML, CSS, JavaScript, imagens e o maior ícone declarado. O comando imprime a tabela por página e falha acima de 512 KB, então o orçamento é obrigatório. O analytics do Umami (4,6 KB, de `cloud.umami.is`) fica fora da conta.

## Arquitetura

As decisões por trás da estrutura estão em [`docs/arquitetura.md`](docs/arquitetura.md). As regras do código (reaproveitamento, CSS, Atomic Design) estão em [`docs/convencoes.md`](docs/convencoes.md). A visão de negócio (problema, solução, riscos) está em [`docs/analise.md`](docs/analise.md).
