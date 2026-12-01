import { getViteConfig } from 'astro/config'

export default getViteConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.{js,mjs}'],
    // Relatório publicado em /tests/, atrás do cookie dos rascunhos (netlify/edge-functions/drafts.js).
    reporters: ['default', ['html', { outputDir: 'dist/tests' }]],
  },
})
