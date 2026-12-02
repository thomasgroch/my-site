// Testes do HTML publicado. Rodam em Node puro, sem navegador: o que antes
// exigia Cypress para checar marcação, idioma e links agora é leitura do
// próprio `dist/`. Pré-requisito: `npm run build` (o script `verify` faz isso).
import { describe, it, expect, beforeAll } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { parseHTML } from 'linkedom'

const DIST = 'dist'
const cache = new Map()

function page(path) {
  if (!cache.has(path)) {
    const file = `${DIST}${path}`
    if (!existsSync(file)) throw new Error(`${file} não existe. Rode "npm run build" antes dos testes.`)
    cache.set(path, parseHTML(readFileSync(file, 'utf8')).document)
  }
  return cache.get(path)
}

beforeAll(() => {
  if (!existsSync(DIST)) throw new Error('dist/ não existe. Rode "npm run build" antes dos testes.')
})

describe('formulário de contato', () => {
  const doc = () => page('/contato/index.html')

  it('envia para a função do Netlify, por htmx e por POST normal', () => {
    const form = doc().querySelector('#contact-form')
    expect(form.getAttribute('action')).toBe('/api/contact')
    expect(form.getAttribute('hx-post')).toBe('/api/contact')
    expect(form.getAttribute('method')).toBe('post')
  })

  it('exige nome, e-mail e mensagem, e deixa telefone e cidade opcionais', () => {
    const field = (id) => doc().querySelector(`#${id}`)
    for (const id of ['nome', 'email', 'mensagem']) expect(field(id).hasAttribute('required'), id).toBe(true)
    for (const id of ['telefone', 'cidade']) expect(field(id).hasAttribute('required'), id).toBe(false)
    expect(field('email').getAttribute('type')).toBe('email')
  })

  it('manda o locale e tem honeypot e botão de envio', () => {
    expect(doc().querySelector('input[name="locale"]').getAttribute('value')).toBe('pt')
    expect(doc().querySelector('input[name="bot-field"]')).not.toBeNull()
    expect(doc().querySelector('#contact-form button[type="submit"]')).not.toBeNull()
  })

  it('tem o alvo do htmx e as caixas de fallback sem JavaScript', () => {
    expect(doc().querySelector('#form-status')).not.toBeNull()
    expect(doc().querySelector('#enviado').textContent).toContain('enviada com sucesso')
    expect(doc().querySelector('#erro').textContent).toContain('algo deu errado')
  })
})

describe('idiomas', () => {
  it('cada página declara a língua certa', () => {
    expect(page('/index.html').documentElement.getAttribute('lang')).toBe('pt-BR')
    expect(page('/en/index.html').documentElement.getAttribute('lang')).toBe('en')
  })

  it('a home em inglês mostra o conteúdo traduzido', () => {
    expect(page('/en/index.html').body.textContent).toContain('Agentic software developer')
    expect(page('/index.html').body.textContent).toContain('Desenvolvedor de software agêntico')
  })

  it('o menu leva para a mesma página no outro idioma, e o rodapé não tem troca de idioma', () => {
    expect(page('/stack/index.html').querySelector('.top a[hreflang]').getAttribute('href')).toBe('/en/stack')
    expect(page('/en/contato/index.html').querySelector('.top a[hreflang]').getAttribute('href')).toBe('/contato')
    expect(page('/stack/index.html').querySelector('footer a[hreflang]')).toBeNull()
  })

  it('canonical e hreflang apontam para as duas versões', () => {
    const doc = page('/en/stack/index.html')
    expect(doc.querySelector('link[rel="canonical"]').getAttribute('href')).toBe('https://thomasdev.xyz/en/stack')
    const alt = [...doc.querySelectorAll('link[rel="alternate"][hreflang]')].map((l) => [l.getAttribute('hreflang'), l.getAttribute('href')])
    expect(alt).toEqual([
      ['pt-BR', 'https://thomasdev.xyz/stack'],
      ['en', 'https://thomasdev.xyz/en/stack'],
      ['x-default', 'https://thomasdev.xyz/stack'],
    ])
  })

  it('a 404 não é indexada e não tem canonical', () => {
    expect(page('/404.html').querySelector('meta[name="robots"]').getAttribute('content')).toBe('noindex')
    expect(page('/404.html').querySelector('link[rel="canonical"]')).toBeNull()
  })
})

describe('detecção de idioma no primeiro acesso', () => {
  // Executa o script inline gerado, com localStorage, navigator e location
  // falsos. Substitui o teste de navegador sem perder o comportamento.
  function run(path, { language, chosen = false }) {
    const doc = page(path)
    const script = [...doc.querySelectorAll('script:not([src])')].find(
      (s) => s.textContent.includes('locale-chosen') && s.textContent.includes('location.replace')
    )
    if (!script) return { script: false, replaced: null }
    const store = chosen ? { 'locale-chosen': '1' } : {}
    const location = { replaced: null, replace(url) { this.replaced = url } }
    const localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v) }
    new Function('localStorage', 'navigator', 'location', script.textContent)(localStorage, { language }, location)
    return { script: true, replaced: location.replaced }
  }

  it('navegador em inglês vai para /en', () => {
    expect(run('/index.html', { language: 'en-US' }).replaced).toBe('/en')
  })

  it('preserva a página ao redirecionar', () => {
    expect(run('/stack/index.html', { language: 'en-GB' }).replaced).toBe('/en/stack')
  })

  it('navegador em português fica onde está', () => {
    expect(run('/index.html', { language: 'pt-BR' }).replaced).toBeNull()
  })

  it('idioma já escolhido não é sobrescrito', () => {
    expect(run('/index.html', { language: 'en-US', chosen: true }).replaced).toBeNull()
  })

  it('as páginas em inglês não carregam o script de redirecionamento', () => {
    expect(run('/en/index.html', { language: 'en-US' }).script).toBe(false)
  })
})

describe('orçamento e higiene das páginas', () => {
  const rotas = ['/index.html', '/en/index.html', '/stack/index.html', '/contato/index.html', '/meta/index.html', '/404.html']

  it('nenhuma página carrega framework de JavaScript', () => {
    for (const rota of rotas) {
      const externos = [...page(rota).querySelectorAll('script[src]')]
        .map((s) => s.getAttribute('src'))
        .filter((src) => !src.includes('umami') && !src.includes('challenges.cloudflare.com'))
      // Só a página única (que inclui o formulário de contato) tem
      // JavaScript próprio, o htmx.
      const unica = ['/index.html', '/en/index.html', '/stack/index.html', '/contato/index.html'].includes(rota)
      expect(externos.length, rota).toBe(unica ? 1 : 0)
    }
  })

  it('toda imagem tem dimensões e texto alternativo', () => {
    for (const rota of rotas) {
      for (const img of page(rota).querySelectorAll('img')) {
        expect(img.hasAttribute('width'), `${rota} ${img.getAttribute('src')}`).toBe(true)
        expect(img.hasAttribute('height'), `${rota} ${img.getAttribute('src')}`).toBe(true)
        expect(img.hasAttribute('alt'), `${rota} ${img.getAttribute('src')}`).toBe(true)
      }
    }
  })

  it('cada página tem um só h1 e um título próprio', () => {
    const titulos = new Set()
    for (const rota of rotas) {
      expect(page(rota).querySelectorAll('h1').length, rota).toBe(1)
      titulos.add(page(rota).title)
    }
    expect(titulos.size).toBe(rotas.length)
  })
})

describe('projetos por tecnologia', () => {
  const docker = () => page('/projetos/stack/docker/index.html')

  it('cada tecnologia tem página própria nos dois idiomas, com h1, canonical e hreflang', () => {
    expect(existsSync(`${DIST}/en/projetos/stack/docker/index.html`)).toBe(true)
    expect(docker().querySelectorAll('h1').length).toBe(1)
    expect(docker().querySelector('link[rel="canonical"]').getAttribute('href')).toBe('https://thomasdev.xyz/projetos/stack/docker')
    expect(docker().querySelectorAll('link[hreflang]').length).toBe(3)
  })

  it('lista só projetos com a tecnologia e marca o filtro ativo', () => {
    expect(docker().querySelectorAll('.pf-item').length).toBeGreaterThan(0)
    expect(docker().querySelector('.side a[aria-current="page"]').getAttribute('href')).toBe('/projetos/stack/docker')
  })

  it('as etiquetas do projeto levam às páginas de tecnologia, que estão no sitemap', () => {
    expect(page('/projetos/hero99/index.html').querySelector('a[href="/projetos/stack/docker"]')).not.toBeNull()
    expect(readFileSync(`${DIST}/sitemap-0.xml`, 'utf8')).toContain('/projetos/stack/docker')
  })

  it('nomes diferentes da mesma tecnologia viram uma página só', () => {
    expect(existsSync(`${DIST}/projetos/stack/kubernetes/index.html`)).toBe(true)
    expect(existsSync(`${DIST}/projetos/stack/k3s/index.html`)).toBe(false)
  })
})

describe('página única', () => {
  const urls = ['/index.html', '/projetos/index.html', '/sobre/index.html', '/stack/index.html', '/contato/index.html']

  it('cada URL de seção traz todas as seções, com título e canonical próprios', () => {
    for (const url of urls) {
      for (const id of ['inicio', 'projetos', 'sobre', 'stack', 'contato']) {
        expect(page(url).querySelector(`section#${id}[data-spy]`), `${url} #${id}`).not.toBeNull()
      }
    }
    expect(page('/sobre/index.html').querySelector('link[rel="canonical"]').getAttribute('href')).toBe('https://thomasdev.xyz/sobre')
    expect(new Set(urls.map((u) => page(u).title)).size).toBe(urls.length)
  })

  it('o menu leva às URLs das seções', () => {
    const hrefs = [...page('/en/index.html').querySelectorAll('.top .menu a[data-section]')].map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual(['/en/sobre', '/en/projetos', '/en/stack', '/en/contato'])
  })

  it('não sobrou nada do tema de terminal', () => {
    const html = readFileSync(`${DIST}/index.html`, 'utf8')
    for (const marca of ['data-frame', 'data-theme', 'class="rain"', 'window"']) expect(html, marca).not.toContain(marca)
  })
})

describe('blog', () => {
  const doc = () => page('/blog/index.html')

  it('é uma página só em inglês: sem hreflang, sem troca de idioma, canonical sem prefixo', () => {
    expect(doc().documentElement.getAttribute('lang')).toBe('en')
    expect(doc().querySelectorAll('link[hreflang]').length).toBe(0)
    expect(doc().querySelectorAll('nav a[hreflang]').length).toBe(0)
    expect(doc().querySelector('link[rel="canonical"]').getAttribute('href')).toBe('https://thomasdev.xyz/blog')
  })

  it('está no menu dos dois idiomas, sempre em /blog', () => {
    for (const rota of ['/index.html', '/en/index.html', '/blog/index.html']) {
      expect(page(rota).querySelector('.top .menu a[href="/blog"]'), rota).not.toBeNull()
    }
    expect(doc().querySelector('.top .menu a[href="/blog"]').getAttribute('aria-current')).toBe('page')
  })

  it('anuncia o feed, e o feed existe e é válido', () => {
    expect(page('/index.html').querySelector('link[type="application/rss+xml"]').getAttribute('href')).toBe('/rss.xml')
    const feed = readFileSync(`${DIST}/rss.xml`, 'utf8')
    expect(feed).toContain('<rss')
    expect(feed).toContain('<language>en</language>')
  })

  it('rascunho é publicado sem ser listado: com noindex, fora da lista, do feed e do sitemap', () => {
    expect(existsSync(`${DIST}/blog/hello-world/index.html`)).toBe(true)
    expect(page('/blog/hello-world/index.html').querySelector('meta[name="robots"]').getAttribute('content')).toBe('noindex')
    expect(doc().querySelector('a[href="/blog/hello-world"]')).toBeNull()
    expect(readFileSync(`${DIST}/rss.xml`, 'utf8')).not.toContain('hello-world')
    expect(readFileSync(`${DIST}/sitemap-0.xml`, 'utf8')).not.toContain('hello-world')
  })

  it('a lista com rascunhos existe em /blog/drafts, fechada (noindex) e fora do sitemap', () => {
    const drafts = page('/blog/drafts/index.html')
    expect(drafts.querySelector('meta[name="robots"]').getAttribute('content')).toBe('noindex')
    expect(drafts.querySelector('a[href="/blog/hello-world"]')).not.toBeNull()
    expect(readFileSync(`${DIST}/sitemap-0.xml`, 'utf8')).not.toContain('/blog/drafts')
  })

  it('o painel do Sveltia é estático, fora dos buscadores', () => {
    expect(existsSync(`${DIST}/admin/config.yml`)).toBe(true)
    expect(readFileSync(`${DIST}/admin/index.html`, 'utf8')).toContain('<meta name="robots" content="noindex" />')
  })
})
