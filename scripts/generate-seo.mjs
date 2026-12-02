// Uruchamiany po "vite build": generuje dist/models-meta.json, dist/sitemap.xml i dist/robots.txt
// z danych domów (constants.tsx). Nowy model = nowe meta dane i wpis w sitemapie, bez ręcznej pracy.
import { build } from 'esbuild';
import { writeFileSync, mkdirSync, rmSync } from 'fs';
import { resolve, dirname } from 'path';
import { pathToFileURL, fileURLToPath } from 'url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tmpDir = resolve(root, 'node_modules/.cache/seo');
const tmp = resolve(tmpDir, 'seo-entry.mjs');
mkdirSync(tmpDir, { recursive: true });

await build({
  stdin: {
    contents: `export { HOUSES } from './constants.tsx'; export { buildModelMeta, buildListMeta, SITE_URL } from './seo.ts';`,
    resolveDir: root,
    loader: 'ts',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  jsx: 'automatic',
  external: ['react', 'react/*', 'react-dom', 'lucide-react'],
  outfile: tmp,
  logLevel: 'error',
});

const { HOUSES, buildModelMeta, buildListMeta, SITE_URL } = await import(pathToFileURL(tmp).href);

const models = {};
for (const h of HOUSES) models[h.id] = buildModelMeta(h);
const out = { list: buildListMeta(HOUSES), models };

const dist = resolve(root, 'dist');
writeFileSync(resolve(dist, 'models-meta.json'), JSON.stringify(out));

const today = new Date().toISOString().slice(0, 10);
const urls = [`${SITE_URL}/`, ...Object.values(models).map((m) => m.url)];
const sitemap =
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map((u) => `  <url><loc>${u.replace(/&/g, '&amp;')}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
  `\n</urlset>\n`;
writeFileSync(resolve(dist, 'sitemap.xml'), sitemap);
writeFileSync(resolve(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

rmSync(tmpDir, { recursive: true, force: true });
console.log(`SEO: ${Object.keys(models).length} modeli -> models-meta.json, sitemap.xml, robots.txt`);
