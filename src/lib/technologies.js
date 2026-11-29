// Catálogo das tecnologias usadas nos projetos (campo `stack`). É a fonte dos
// nomes e dos grupos do filtro da home.
//
// O schema (src/content.config.js) passa cada nome por `canonicalTech`: grafias
// diferentes viram o nome do catálogo (ignorando maiúsculas, pontos, espaços e
// hífens, e os apelidos de `aliases`). Nome que não está aqui derruba o build,
// então tecnologia nova entra primeiro neste arquivo.

export const TECH_GROUPS = [
  { id: 'front', label: { pt: 'Front-end', en: 'Front-end' } },
  { id: 'back', label: { pt: 'Back-end', en: 'Back-end' } },
  { id: 'data', label: { pt: 'Banco de dados', en: 'Databases' } },
  { id: 'infra', label: { pt: 'Infraestrutura', en: 'Infrastructure' } },
  { id: 'misc', label: { pt: 'Outros', en: 'Other' } },
]

export const TECHNOLOGIES = [
  { name: 'TypeScript', group: 'front', aliases: ['ts'] },
  { name: 'Vue.js', group: 'front', aliases: ['vue', 'vuejs'] },
  { name: 'Preact', group: 'front' },
  { name: 'Vite', group: 'front' },
  { name: 'Tailwind CSS', group: 'front', aliases: ['tailwind'] },
  { name: 'WebAssembly', group: 'front', aliases: ['wasm'] },
  { name: 'PHP', group: 'back' },
  { name: 'CodeIgniter', group: 'back' },
  { name: 'Rust', group: 'back' },
  { name: 'Bevy', group: 'back' },
  { name: 'GraphQL', group: 'back' },
  { name: 'MySQL', group: 'data' },
  { name: 'MariaDB', group: 'data' },
  { name: 'Docker', group: 'infra' },
  { name: 'Kubernetes', group: 'infra', aliases: ['k8s', 'k3s', 'Kubernetes (k3s)'] },
  { name: 'Argo CD', group: 'infra', aliases: ['argo'] },
  { name: 'Ansible', group: 'infra' },
  { name: 'Vagrant', group: 'infra' },
  { name: 'Linux', group: 'infra' },
  { name: 'AWS', group: 'infra' },
  { name: 'Netlify', group: 'infra' },
  { name: 'Cloudflare Pages', group: 'infra', aliases: ['cloudflare'] },
  { name: 'CI/CD', group: 'infra', aliases: ['ci', 'cd'] },
  { name: 'Git', group: 'infra' },
  { name: 'Selenium', group: 'misc' },
  { name: 'Passbolt', group: 'misc' },
]

const key = (name) => name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')
const index = new Map(TECHNOLOGIES.flatMap((tech) => [tech.name, ...(tech.aliases ?? [])].map((name) => [key(name), tech])))

// Nome canônico, ou undefined se a tecnologia não está no catálogo.
export const canonicalTech = (name) => index.get(key(name))?.name
export const techOf = (name) => index.get(key(name))
// Trecho de URL da página da tecnologia: 'Tailwind CSS' → 'tailwind-css'.
export const techSlug = (name) =>
  canonicalTech(name)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
