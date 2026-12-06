// 멀티 캘린더 · 가계부 연금저축 시세 (네이버 증권 실시간 시세를 대신 불러 주기)
// - ?codes=360200,367380 → 국내 상장 종목(ETF 포함) 현재가
// 브라우저에서는 증권 시세 주소를 바로 부를 수 없어서(CORS) 이 함수가 대신 불러 줍니다. 키는 필요 없어요.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' } });
const num = (v: unknown) => Number(String(v ?? '').replace(/,/g, '')) || 0;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  const u = new URL(req.url);
  const codes = [...new Set((u.searchParams.get('codes') ?? '').split(',').map((s) => s.trim()).filter((s) => /^\d{6}$/.test(s)))].slice(0, 20);
  if (!codes.length) return json({ items: [] });
  const r = await fetch(`https://polling.finance.naver.com/api/realtime/domestic/stock/${codes.join(',')}`, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!r.ok) return json({ error: `naver_${r.status}` }, 502);
  const j = await r.json();
  const items = (j.datas ?? []).map((d: Record<string, unknown>) => ({
    code: d.itemCode, name: d.stockName, price: num(d.closePrice),
    change: num(d.compareToPreviousClosePrice), ratio: Number(d.fluctuationsRatio ?? 0),
    at: d.localTradedAt ?? null, market: d.marketStatus ?? null,
  }));
  return new Response(JSON.stringify({ items }), {
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=60' },
  });
});
