// 멀티 캘린더 · 독서 탭 책 찾기 (카카오 책 검색 대신 불러 주기)
// - ?q=검색어  → 카카오 책 검색 결과 (제목·지은이·옮긴이·출판사·ISBN·표지 주소)
// - ?img=표지주소 → 카카오 표지 그림을 그대로 전달 (앱이 표지를 작게 줄여 기록과 함께 저장할 수 있게)
// 카카오 REST API 키는 이 함수의 Secret(KAKAO_REST_KEY)에만 두고, index.html 에는 넣지 않습니다.
const KEY = Deno.env.get('KAKAO_REST_KEY') ?? '';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  const u = new URL(req.url);

  const img = u.searchParams.get('img');
  if (img) {
    let t: URL;
    try { t = new URL(img); } catch { return json({ error: 'bad_url' }, 400); }
    if (t.protocol !== 'https:' || !/(^|\.)(kakaocdn\.net|daumcdn\.net)$/.test(t.hostname)) return json({ error: 'bad_host' }, 400);
    const r = await fetch(t);
    const type = r.headers.get('Content-Type') ?? '';
    if (!r.ok || !type.startsWith('image/')) return json({ error: 'no_image' }, 502);
    return new Response(r.body, { headers: { ...CORS, 'Content-Type': type, 'Cache-Control': 'public, max-age=86400' } });
  }

  const q = (u.searchParams.get('q') ?? '').trim().slice(0, 100);
  if (!q) return json({ items: [] });
  if (!KEY) return json({ error: 'no_key' }, 500);
  const r = await fetch(`https://dapi.kakao.com/v3/search/book?size=20&query=${encodeURIComponent(q)}`, {
    headers: { Authorization: `KakaoAK ${KEY}` },
  });
  if (!r.ok) return json({ error: `kakao_${r.status}` }, 502);
  const j = await r.json();
  const items = (j.documents ?? []).map((d: Record<string, unknown>) => ({
    title: d.title, authors: d.authors, translators: d.translators, publisher: d.publisher,
    isbn: d.isbn, date: String(d.datetime ?? '').slice(0, 10), thumbnail: d.thumbnail,
  }));
  return json({ items });
});
