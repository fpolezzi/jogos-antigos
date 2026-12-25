// Ponte: mostra em jogosantigos.100ideias.com.br o que está publicado no GitHub Pages.
// Cada push na main já aparece nos dois endereços; só precisa publicar a ponte de novo se ESTE arquivo mudar.
const BASE = '/jogos-antigos', ORIGEM = 'https://fpolezzi.github.io' + BASE;
export default {
  async fetch(req) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Não permitido', { status: 405 });
    const u = new URL(req.url), h = new Headers();
    for (const k of ['if-none-match', 'if-modified-since', 'range', 'accept']) { const v = req.headers.get(k); if (v) h.set(k, v); }
    const r = await fetch(ORIGEM + u.pathname + u.search, { method: req.method, headers: h, redirect: 'manual' });
    const out = new Response(r.body, r), loc = r.headers.get('location');
    if (loc) { const l = new URL(loc, ORIGEM); if (l.host === 'fpolezzi.github.io') out.headers.set('location', u.origin + (l.pathname.replace(BASE, '') || '/') + l.search); }
    return out;
  }
};
