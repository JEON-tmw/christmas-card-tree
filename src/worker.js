// 카드 저장/불러오기. 저장된 카드는 30일 뒤 KV가 자동으로 지웁니다.
const DAYS = 30;
const MAX_BODY = 900_000;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  });

const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function create(request, env, url) {
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return json({ error: 'origin' }, 403);
  if (Number(request.headers.get('content-length') || 0) > MAX_BODY) return json({ error: 'too_big' }, 413);
  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ error: 'too_big' }, 413);
  let body;
  try { body = JSON.parse(raw); } catch { return json({ error: 'bad_json' }, 400); }
  const card = {
    to: text(body?.to, 20),
    from: text(body?.from, 20),
    msg: text(body?.msg, 500),
    p: [0, 1, 2, 3].includes(body?.p) ? body.p : 1,
  };
  if (!card.from || !card.msg) return json({ error: 'missing' }, 400);
  if (body.photo) {
    if (typeof body.photo !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(body.photo))
      return json({ error: 'bad_photo' }, 400);
    card.photo = body.photo;
  }
  card.until = Date.now() + DAYS * 86400_000;
  const id = newId();
  try {
    await env.CARDS.put(id, JSON.stringify(card), { expirationTtl: DAYS * 86400 });
  } catch {
    return json({ error: 'full' }, 503); // 무료 한도(하루 1,000번) 초과 등
  }
  return json({ id, until: card.until }, 201);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/cards' && request.method === 'POST') return create(request, env, url);
    const m = url.pathname.match(/^\/api\/cards\/([A-Za-z0-9_-]{22})$/);
    if (m && request.method === 'GET') {
      const card = await env.CARDS.get(m[1]);
      return card ? json(JSON.parse(card)) : json({ error: 'gone' }, 404);
    }
    if (url.pathname.startsWith('/api/')) return json({ error: 'not_found' }, 404);

    // 첫 화면: 카카오톡 미리보기 그림 주소를 실제 도메인으로 채움
    const page = await env.ASSETS.fetch(request);
    if (url.pathname !== '/' || !page.ok) return page;
    const html = (await page.text()).replaceAll('__ORIGIN__', url.origin);
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
  },
};
