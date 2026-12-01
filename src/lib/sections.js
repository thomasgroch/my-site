// Seções da página única, na ordem em que aparecem. Cada uma tem URL própria
// (`path`, sem prefixo de idioma): abrir a URL mostra a página inteira já
// rolada até a seção, e rolar a página troca a URL (ver OnePage.astro).
export const SECTIONS = [
  { id: 'inicio', path: '/', nav: 'nav_home' },
  { id: 'sobre', path: '/sobre', nav: 'nav_about' },
  { id: 'projetos', path: '/projetos', nav: 'nav_projects' },
  { id: 'stack', path: '/stack', nav: 'nav_stack' },
  { id: 'contato', path: '/contato', nav: 'nav_contact' },
]
