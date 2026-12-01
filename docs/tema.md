# Mudar o visual

Tudo em `src/styles/tokens.css`. Não use cores nos componentes.

| Quero mudar | Token |
|---|---|
| Fundo, texto, acento | `--color-*` |
| Hover de links | `--color-hover` |
| Texto sobre acento | `--color-on-accent` |
| Gradiente dos títulos | `--gradient-brand` |
| Hover/ativo sobre vidro | `--overlay-1..3` |
| Barra do menu | `--topbar-bg` |
| Manchas do fundo | `--blob-1..3` |
| Vidro | `--glass-*` |

Exceção: `theme-color` em `Layout.astro` = `--color-bg` (copiar à mão).

Cor nova? Crie token, use `var(--token)`.
