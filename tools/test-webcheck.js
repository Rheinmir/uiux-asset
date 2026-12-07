// Tự kiểm api/_webcheck.js + api/webcheck.js — offline, không gọi mạng.
//   node tools/test-webcheck.js
// 1. score(): 4 báo cáo vimuse.app ngày 7/12 (kết quả từng tiêu chí) → đúng điểm nhóm và điểm tổng của họ.
// 2. audit() trên một web giả (fetch/DNS/TLS giả): đủ 61 tiêu chí, id không trùng, các mục chính đúng.
// 3. cleanDomain() và privateIp() chặn tên miền lạ và IP nội bộ (SSRF).
const assert = require('assert');
const { audit, score, CRITERIA, GROUPS, WEIGHT } = require('../api/_webcheck');
const { cleanDomain, privateIp } = require('../api/webcheck');

// pass/fail ids from each vimuse report; ids not listed were «na». vnexpress.net was not used to fit the weights.
const VIMUSE = {
  'vimuse.app': { pass: 'f-status f-text f-links f-404 f-icon u-viewport u-zoom u-h1 u-names u-landmarks u-labels b-title b-desc b-contact b-about b-org l-privacy l-terms l-owner-vn l-refund l-ads-vn s-index s-robots s-canonical s-sitemap s-og s-og-image s-ai-bots s-llms s-jsonld p-time p-compress p-size p-blocking p-hosts x-https x-redirect x-mixed x-hsts x-nosniff x-frame x-csp x-referrer x-secrets x-cert x-spf x-dmarc x-version g-lang g-match g-charset',
    fail: 'l-moit-vn',
    cats: {"function": 100, "ux": 100, "business": 100, "legal": 88, "seo": 100, "speed": 100, "security": 100, "language": 100}, overall: 99, critical: [] },
  'example.com': { pass: 'f-status f-404 f-icon u-viewport u-zoom b-title s-index s-robots p-time p-size p-blocking p-hosts x-https x-mixed x-secrets x-cert x-spf x-dmarc x-dkim x-version g-lang g-charset',
    fail: 'f-text b-desc b-org s-canonical s-sitemap s-og x-redirect x-hsts x-nosniff x-frame x-csp x-referrer',
    cats: {"function": 73, "ux": 100, "business": 38, "legal": null, "seo": 54, "speed": 100, "security": 71, "language": 100}, overall: 76, critical: [] },
  'info.cern.ch': { pass: 'f-status f-text f-links f-404 f-icon u-h1 u-names b-title b-about s-index s-robots p-time p-size p-blocking p-hosts x-secrets x-version',
    fail: 'u-viewport u-landmarks b-desc b-contact b-org l-privacy l-terms s-canonical s-sitemap s-og x-https x-redirect x-nosniff x-frame x-csp x-referrer g-lang g-charset',
    cats: {"function": 100, "ux": 45, "business": 38, "legal": 0, "seo": 54, "speed": 100, "security": 33, "language": 0}, overall: 52, critical: ["x-https"] },
  'vnexpress.net': { pass: 'f-status f-text f-links f-icon u-viewport u-zoom u-h1 u-alt u-names u-landmarks b-title b-contact b-about b-org l-privacy l-terms l-ads-vn s-index s-canonical s-sitemap s-og s-og-image s-jsonld p-time p-compress p-size p-blocking p-hosts x-https x-redirect x-mixed x-cookies x-secrets x-cert x-spf x-dmarc x-version g-lang g-match g-charset',
    fail: 'u-labels b-desc l-cookie p-dims x-hsts x-nosniff x-frame x-csp x-referrer g-hreflang',
    cats: {"function": 100, "ux": 89, "business": 77, "legal": 82, "seo": 100, "speed": 87, "security": 82, "language": 83}, overall: 89, critical: [] },
};

(async () => {
  assert.strictEqual(CRITERIA.length, 61, '61 tiêu chí');
  assert.strictEqual(new Set(CRITERIA.map((c) => c[0])).size, 61, 'id không trùng');
  assert.deepStrictEqual(GROUPS.map((g) => g[2]).reduce((a, b) => a + b), 100, 'trọng số nhóm cộng 100');
  for (const [g] of GROUPS) assert.ok(CRITERIA.some((c) => c[1] === g), `nhóm ${g} có tiêu chí`);

  let groups = 0;
  for (const [site, v] of Object.entries(VIMUSE)) {
    const st = {};
    for (const id of v.pass.split(' ').filter(Boolean)) st[id] = 'pass';
    for (const id of v.fail.split(' ').filter(Boolean)) st[id] = 'fail';
    const results = CRITERIA.map(([id, cat, severity]) => ({ id, cat, severity, status: st[id] || 'na' }));
    const s = score(results);
    assert.deepStrictEqual(s.cats, v.cats, `${site}: điểm nhóm`);
    assert.strictEqual(s.overall, v.overall, `${site}: điểm tổng`);
    assert.deepStrictEqual(s.critical, v.critical, `${site}: lỗi nghiêm trọng`);
    groups += Object.keys(v.cats).length;
  }

  // a fake site: https, good headers, a few problems on purpose
  const HTML = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Cửa hàng Mẫu — đồ gốm thủ công</title>
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="Cửa hàng Mẫu bán đồ gốm thủ công làm tại Bát Tràng, giao hàng toàn quốc trong ba ngày.">
<link rel="icon" href="/favicon.png"><link rel="canonical" href="https://mau.vn/"><meta property="og:title" content="Mẫu"><meta property="og:image" content="https://mau.vn/og.png">
<script src="https://www.googletagmanager.com/gtag/js?id=G-1"></script>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Mẫu"}</script></head>
<body><header><nav><a href="/gioi-thieu">Giới thiệu</a> <a href="/lien-he">Liên hệ</a> <a href="/gio-hang"><svg></svg></a></nav></header>
<main><h1>Gốm Mẫu</h1><p>${'Đây là những sản phẩm gốm của chúng tôi, được làm bằng tay và nung trong lò củi. Các bạn có thể đặt hàng trực tuyến và thanh toán khi nhận. '.repeat(4)}</p>
<img src="/a.jpg" alt="Bình gốm" width="300" height="200"><img src="http://cdn.mau.vn/b.jpg">
<form method="post" action="/dat-hang"><input id="q" name="q"><button>Mua ngay</button></form>
<p>Sản phẩm tốt nhất Việt Nam.</p></main>
<footer><a href="/chinh-sach-bao-mat">Chính sách bảo mật</a> <a href="/dieu-khoan">Điều khoản</a> Công ty TNHH Mẫu, mã số thuế 0101234567</footer></body></html>`;
  const hdr = (o) => new Headers(o);
  const SITE = {
    'https://mau.vn/': { status: 200, body: HTML, headers: hdr({ 'content-type': 'text/html; charset=utf-8', 'content-encoding': 'br',
      'strict-transport-security': 'max-age=31536000', 'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN', server: 'nginx/1.18.0' }) },
    'https://mau.vn/robots.txt': { status: 200, body: 'User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nDisallow: /\n\nSitemap: https://mau.vn/sitemap.xml' },
    'https://mau.vn/og.png': { status: 200, body: '', headers: hdr({ 'content-type': 'image/png' }) },
    'https://mau.vn/gioi-thieu': { status: 200 }, 'https://mau.vn/lien-he': { status: 404 }, 'https://mau.vn/gio-hang': { status: 200 },
    'http://mau.vn/': { status: 301, headers: hdr({ location: 'https://mau.vn/' }) },
  };
  const fetch = async (url) => {
    const u = String(url);
    const hit = SITE[u] || (u.includes('__uiux-webcheck-') ? { status: 404 } : { status: 404, body: 'not found' });
    return { ok: hit.status >= 200 && hit.status < 300, status: hit.status, url: u, headers: hit.headers || hdr({}), text: async () => hit.body || '' };
  };
  const dns = { 'mau.vn': ['v=spf1 include:_spf.google.com ~all'], '_dmarc.mau.vn': ['v=DMARC1; p=none'] };
  const rep = await audit('mau.vn', {}, { fetch, resolveTxt: async (n) => (dns[n] || []).map((t) => [t]), resolveMx: async () => [{ exchange: 'mx.mau.vn' }], certDays: async () => 60 });
  assert.strictEqual(rep.state, 'ok');
  assert.strictEqual(rep.results.length, 61, 'báo cáo có 61 dòng');
  const S = Object.fromEntries(rep.results.map((r) => [r.id, r.status]));
  const want = { 'f-status': 'pass', 'f-links': 'fail', 'f-404': 'pass', 'f-icon': 'pass', 'u-viewport': 'pass', 'u-h1': 'pass', 'u-alt': 'fail',
    'u-names': 'fail', 'u-landmarks': 'pass', 'u-labels': 'fail', 'b-title': 'pass', 'b-desc': 'pass', 'b-contact': 'pass', 'b-about': 'pass', 'b-org': 'pass',
    'l-privacy': 'pass', 'l-terms': 'pass', 'l-cookie': 'fail', 'l-cookie-eu': 'na', 'l-owner-vn': 'pass', 'l-moit-vn': 'fail', 'l-refund': 'fail', 'l-ads-vn': 'fail',
    's-index': 'pass', 's-robots': 'pass', 's-sitemap': 'pass', 's-og': 'pass', 's-og-image': 'pass', 's-ai-bots': 'fail', 's-llms': 'na', 's-jsonld': 'pass',
    'p-compress': 'pass', 'p-dims': 'fail', 'x-https': 'pass', 'x-redirect': 'pass', 'x-mixed': 'fail', 'x-password': 'pass', 'x-hsts': 'pass', 'x-cookies': 'na',
    'x-nosniff': 'pass', 'x-frame': 'pass', 'x-csp': 'fail', 'x-referrer': 'fail', 'x-secrets': 'pass', 'x-cert': 'pass', 'x-spf': 'pass', 'x-dmarc': 'pass',
    'x-dkim': 'na', 'x-version': 'fail', 'g-lang': 'pass', 'g-match': 'pass', 'g-target': 'na', 'g-charset': 'pass', 'g-hreflang': 'na' };
  for (const [id, s] of Object.entries(want)) assert.strictEqual(S[id], s, `mau.vn ${id}`);
  assert.deepStrictEqual(rep.target, { lang: 'vi', country: 'VN' }, 'khách mục tiêu tự nhận');
  assert.ok(rep.overall > 0 && rep.overall < 100);

  // EU target: tracker without consent fails the EU check too
  const eu = await audit('mau.vn', { country: 'DE' }, { fetch, resolveTxt: async () => [], certDays: async () => 60 });
  assert.strictEqual(eu.results.find((r) => r.id === 'l-cookie-eu').status, 'fail', 'EU: hỏi đồng ý trước khi theo dõi');
  assert.strictEqual(eu.results.find((r) => r.id === 'l-owner-vn').status, 'na', 'ngoài VN: không xét thông tin chủ web');

  // input guard
  assert.strictEqual(cleanDomain('https://Vidu.VN/abc?x=1'), 'vidu.vn');
  for (const bad of ['', 'localhost', '127.0.0.1', 'a', 'printer.local', 'x'.repeat(300) + '.com', 'javascript:alert(1)']) assert.strictEqual(cleanDomain(bad), '', `chặn «${bad.slice(0, 20)}»`);
  for (const ip of ['10.1.2.3', '127.0.0.1', '169.254.169.254', '172.20.0.1', '192.168.1.1', '100.100.1.1', '::1', 'fd00::1', 'fe80::1', '::ffff:10.0.0.1']) assert.ok(privateIp(ip), `IP nội bộ ${ip}`);
  for (const ip of ['8.8.8.8', '1.1.1.1', '2606:4700::1111']) assert.ok(!privateIp(ip), `IP công khai ${ip}`);

  console.log(`test-webcheck: ok — ${Object.keys(VIMUSE).length} báo cáo vimuse (${groups} điểm nhóm) khớp, web giả 61/61 tiêu chí, chặn SSRF`);
})().catch((e) => { console.error(e); process.exit(1); });
