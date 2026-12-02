// Vercel Routing Middleware: strona modelu (/?model=...) z meta danymi wstawionymi po stronie serwera.
// Google, Facebook, Messenger itd. od razu widzą właściwy tytuł, opis, zdjęcie i dane produktu (cenę),
// bez uruchamiania JavaScriptu. Dla użytkownika strona działa dokładnie tak samo jak wcześniej.
// Meta dane biorą się z dist/models-meta.json, generowanego przy każdym buildzie z constants.tsx.

export const config = { matcher: '/' };

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export default async function middleware(request) {
  const url = new URL(request.url);
  const id = url.searchParams.get('model');

  try {
    const [htmlRes, dataRes] = await Promise.all([
      fetch(new URL('/index.html', url)),
      fetch(new URL('/models-meta.json', url)),
    ]);
    if (!htmlRes.ok || !dataRes.ok) return; // brak danych = zwykła strona
    let html = await htmlRes.text();
    const data = await dataRes.json();

    const m = id ? data.models[id] : null;
    const meta = m || data.list;
    const first = data.models[Object.keys(data.models)[0]];
    const image = m ? m.image : first && first.image;

    const tags = [
      `<title>${esc(meta.title)}</title>`,
      `<meta name="description" content="${esc(meta.description)}" />`,
      `<link rel="canonical" href="${esc(meta.url)}" />`,
      `<meta property="og:type" content="${m ? 'product' : 'website'}" />`,
      `<meta property="og:locale" content="pl_PL" />`,
      `<meta property="og:site_name" content="Starter Home" />`,
      `<meta property="og:title" content="${esc(meta.title)}" />`,
      `<meta property="og:description" content="${esc(meta.description)}" />`,
      `<meta property="og:url" content="${esc(meta.url)}" />`,
      image ? `<meta property="og:image" content="${esc(image)}" />` : '',
      `<meta name="twitter:card" content="summary_large_image" />`,
      m ? `<script type="application/ld+json">${JSON.stringify(m.jsonLd).replace(/</g, '\\u003c')}</script>` : '',
    ]
      .filter(Boolean)
      .join('\n    ');

    html = html
      .replace(/<title>[\s\S]*?<\/title>/, '')
      .replace(/<meta name="description"[^>]*>/, '')
      .replace(/<link rel="canonical"[^>]*>/, '')
      .replace('</head>', `    ${tags}\n  </head>`);

    return new Response(html, {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (e) {
    return; // w razie błędu Vercel poda zwykły index.html
  }
}
