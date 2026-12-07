// Website check engine: 61 criteria in 8 groups, scored like vimuse.app «Kiểm tra website» (owner m1a24fdadc202643).
// The method (groups, severities, «not measured» rule, group weights 20/15/15/10…) comes from their public page and
// from 4 reports read on 7/12 (vimuse.app 99, example.com 76, info.cern.ch 52, vnexpress.net 89). Their criterion weights
// are server-side: WEIGHT below is a fit (base critical 5, major 3, minor 2, plus OVERRIDE) that gives the same 32 group
// scores and 4 overall scores from their per-criterion results. Check titles and fix tips are our own words.
// audit(domain, { lang, country }, deps) — deps = { fetch, resolveTxt, resolveMx, certDays } so tests run offline.

const GROUPS = [
  ['function', 'Chức năng', 20], ['ux', 'UX/UI', 15], ['business', 'Nghiệp vụ', 10], ['legal', 'Pháp lý', 10],
  ['seo', 'SEO', 15], ['speed', 'Tốc độ', 10], ['security', 'Bảo mật', 10], ['language', 'Ngôn ngữ', 10],
];
const BASE = { critical: 5, major: 3, minor: 2 };
const OVERRIDE = { 'f-icon': 1, 'u-viewport': 4, 'l-terms': 4, 's-robots': 4, 'p-time': 4, 'x-https': 7, 'x-redirect': 4,
  'x-mixed': 4, 'x-cookies': 4, 'x-nosniff': 1, 'x-frame': 1, 'x-referrer': 1, 'x-spf': 3, 'x-dmarc': 3, 'x-version': 3, 'g-lang': 4, 'g-charset': 3 };

// [id, group, severity, title, fix]
const CRITERIA = [
  ['f-status', 'function', 'critical', 'Trang chủ trả mã 2xx', 'Trang chủ lỗi hoặc không trả lời: kiểm tra máy chủ, DNS và chứng chỉ.'],
  ['f-text', 'function', 'major', 'HTML có chữ đọc được khi chưa chạy JavaScript', 'Render phía máy chủ (SSR/SSG) để máy tìm kiếm và trình đọc màn hình thấy nội dung.'],
  ['f-links', 'function', 'major', '6 liên kết nội bộ đầu tiên mở được', 'Sửa hoặc bỏ liên kết hỏng trên trang chủ.'],
  ['f-404', 'function', 'minor', 'Địa chỉ không tồn tại trả mã 404', 'Cho trang lỗi trả đúng mã 404, đừng trả 200 hay chuyển về trang chủ.'],
  ['f-icon', 'function', 'minor', 'Có favicon', 'Thêm <link rel="icon"> hoặc tệp /favicon.ico.'],
  ['u-viewport', 'ux', 'major', 'Có meta viewport cho điện thoại', 'Thêm <meta name="viewport" content="width=device-width, initial-scale=1">.'],
  ['u-zoom', 'ux', 'minor', 'Không chặn phóng to', 'Bỏ user-scalable=no và maximum-scale dưới 5.'],
  ['u-h1', 'ux', 'major', 'Có một thẻ h1', 'Thêm một <h1> nói trang này làm gì.'],
  ['u-alt', 'ux', 'major', 'Mọi ảnh có thuộc tính alt', 'Ghi alt mô tả ảnh; ảnh trang trí để alt="".'],
  ['u-names', 'ux', 'minor', 'Liên kết nào cũng có tên đọc được', 'Liên kết chỉ có icon cần aria-label hoặc chữ ẩn.'],
  ['u-landmarks', 'ux', 'minor', 'Có vùng header/nav và main', 'Bọc đầu trang bằng <header> hoặc <nav>, nội dung bằng <main>.'],
  ['u-labels', 'ux', 'minor', 'Ô nhập có nhãn', 'Gắn <label for> hoặc aria-label cho mỗi ô nhập.'],
  ['b-title', 'business', 'major', 'Tiêu đề trang 10–70 ký tự', 'Viết <title> ngắn, nêu tên và việc chính.'],
  ['b-desc', 'business', 'major', 'Mô tả trang 50–170 ký tự', 'Thêm <meta name="description"> tóm tắt trang.'],
  ['b-contact', 'business', 'major', 'Thấy cách liên hệ ngay trên trang chủ', 'Thêm số điện thoại, email hoặc liên kết trang liên hệ.'],
  ['b-about', 'business', 'minor', 'Có trang giới thiệu', 'Thêm liên kết «Giới thiệu» / «About».'],
  ['b-org', 'business', 'minor', 'Có dữ liệu có cấu trúc về tổ chức hoặc sản phẩm', 'Thêm JSON-LD Organization, LocalBusiness hoặc Product.'],
  ['l-privacy', 'legal', 'major', 'Có liên kết chính sách bảo mật', 'Thêm trang và liên kết «Chính sách bảo mật».'],
  ['l-terms', 'legal', 'major', 'Có liên kết điều khoản sử dụng', 'Thêm trang và liên kết «Điều khoản».'],
  ['l-cookie', 'legal', 'minor', 'Có hỏi đồng ý khi dùng công cụ theo dõi', 'Dùng một khung đồng ý cookie (CMP) khi nạp Google Analytics, Meta Pixel…'],
  ['l-cookie-eu', 'legal', 'major', 'Hỏi đồng ý trước khi nạp công cụ theo dõi (EU, EEA, Anh)', 'Chỉ nạp script theo dõi sau khi người dùng đồng ý.'],
  ['l-owner-vn', 'legal', 'major', 'Hiện thông tin chủ web (tên, mã số thuế/ĐKKD)', 'Ghi tên doanh nghiệp và mã số thuế ở chân trang.'],
  ['l-moit-vn', 'legal', 'minor', 'Web bán hàng có biểu tượng đã thông báo Bộ Công Thương', 'Đăng ký trên online.gov.vn và gắn biểu tượng ở chân trang.'],
  ['l-refund', 'legal', 'minor', 'Có chính sách đổi trả, hoàn tiền', 'Thêm trang «Đổi trả / Hoàn tiền» và liên kết từ chân trang.'],
  ['l-ads-vn', 'legal', 'minor', 'Không dùng từ so sánh tuyệt đối trong quảng cáo', 'Bỏ các từ «tốt nhất», «số 1», «duy nhất», «rẻ nhất» nếu không có chứng cứ.'],
  ['s-index', 'seo', 'major', 'Trang chủ cho phép lập chỉ mục', 'Bỏ noindex trong meta robots và tiêu đề X-Robots-Tag.'],
  ['s-robots', 'seo', 'major', 'robots.txt không chặn trang chủ', 'Bỏ «Disallow: /» cho User-agent: *.'],
  ['s-canonical', 'seo', 'minor', 'Có link canonical', 'Thêm <link rel="canonical" href="…">.'],
  ['s-sitemap', 'seo', 'minor', 'Có sitemap', 'Tạo /sitemap.xml và khai trong robots.txt.'],
  ['s-og', 'seo', 'minor', 'Có og:title và og:image', 'Thêm thẻ Open Graph để link chia sẻ có tiêu đề và ảnh.'],
  ['s-og-image', 'seo', 'minor', 'Ảnh og:image mở được', 'Sửa đường dẫn og:image thành URL ảnh tuyệt đối trả 200.'],
  ['s-ai-bots', 'seo', 'minor', 'Không chặn bot của trợ lý AI', 'Đừng Disallow GPTBot, ClaudeBot, PerplexityBot… nếu muốn được trích dẫn.'],
  ['s-llms', 'seo', 'minor', '/llms.txt là văn bản thật', 'Trả /llms.txt dạng text/plain hoặc markdown, không phải trang HTML.'],
  ['s-jsonld', 'seo', 'minor', 'JSON-LD đúng cú pháp', 'Sửa khối <script type="application/ld+json"> cho đúng JSON.'],
  ['p-time', 'speed', 'major', 'HTML tải xong trong 1,2 giây', 'Bật cache, CDN, giảm xử lý phía máy chủ.'],
  ['p-compress', 'speed', 'major', 'Máy chủ nén gzip hoặc brotli', 'Bật nén gzip/brotli cho HTML, CSS, JS.'],
  ['p-size', 'speed', 'minor', 'HTML không quá 500 KB', 'Bớt dữ liệu nhúng và SVG lớn trong HTML.'],
  ['p-blocking', 'speed', 'minor', 'Không quá 3 script chặn hiển thị trong head', 'Thêm defer hoặc async cho script trong <head>.'],
  ['p-dims', 'speed', 'minor', 'Ảnh khai width và height', 'Ghi width/height cho <img> để trang không nhảy khi tải.'],
  ['p-hosts', 'speed', 'minor', 'Script từ không quá 6 tên miền ngoài', 'Gom hoặc bỏ bớt script bên thứ ba.'],
  ['x-https', 'security', 'critical', 'Chạy trên HTTPS', 'Cài chứng chỉ TLS (Let\'s Encrypt miễn phí) và phục vụ qua https://.'],
  ['x-redirect', 'security', 'major', 'http:// tự chuyển sang https://', 'Chuyển hướng 301 mọi yêu cầu http sang https.'],
  ['x-mixed', 'security', 'major', 'Không tải tài nguyên qua http:// trên trang https', 'Đổi src/href http:// thành https://.'],
  ['x-password', 'security', 'critical', 'Ô mật khẩu và form chỉ gửi qua HTTPS', 'Đặt action của form về https:// và phục vụ trang qua HTTPS.'],
  ['x-hsts', 'security', 'major', 'Có Strict-Transport-Security', 'Thêm tiêu đề Strict-Transport-Security: max-age=31536000.'],
  ['x-cookies', 'security', 'major', 'Cookie có cờ Secure', 'Đặt Secure (và HttpOnly, SameSite) cho cookie.'],
  ['x-nosniff', 'security', 'minor', 'Có X-Content-Type-Options: nosniff', 'Thêm tiêu đề X-Content-Type-Options: nosniff.'],
  ['x-frame', 'security', 'minor', 'Chặn trang khác nhúng vào iframe', 'Thêm X-Frame-Options: SAMEORIGIN hoặc CSP frame-ancestors.'],
  ['x-csp', 'security', 'minor', 'Có Content-Security-Policy', 'Thêm tiêu đề Content-Security-Policy.'],
  ['x-referrer', 'security', 'minor', 'Có Referrer-Policy', 'Thêm Referrer-Policy: strict-origin-when-cross-origin.'],
  ['x-secrets', 'security', 'critical', 'Không lộ khoá bí mật trong HTML', 'Thu hồi khoá bị lộ ngay, chuyển gọi API về phía máy chủ.'],
  ['x-cert', 'security', 'major', 'Chứng chỉ còn hạn trên 14 ngày', 'Gia hạn chứng chỉ, bật tự gia hạn.'],
  ['x-spf', 'security', 'minor', 'Tên miền có bản ghi SPF', 'Thêm TXT «v=spf1 … -all» cho tên miền.'],
  ['x-dmarc', 'security', 'minor', 'Tên miền có bản ghi DMARC', 'Thêm TXT _dmarc «v=DMARC1; p=quarantine».'],
  ['x-dkim', 'security', 'minor', 'Email của tên miền có DKIM', 'Bật ký DKIM ở dịch vụ email và thêm khoá vào DNS.'],
  ['x-version', 'security', 'minor', 'Không lộ phiên bản máy chủ', 'Ẩn số phiên bản trong Server và X-Powered-By.'],
  ['g-lang', 'language', 'major', 'Thẻ <html> có lang hợp lệ', 'Thêm lang, ví dụ <html lang="vi">.'],
  ['g-match', 'language', 'major', 'lang khớp với chữ trên trang', 'Sửa lang cho đúng tiếng của nội dung.'],
  ['g-target', 'language', 'major', 'Trang viết bằng tiếng của khách mục tiêu', 'Thêm bản dịch cho khách mục tiêu.'],
  ['g-charset', 'language', 'minor', 'Mã hoá UTF-8', 'Khai <meta charset="utf-8"> và Content-Type; charset=utf-8.'],
  ['g-hreflang', 'language', 'minor', 'hreflang có bản của chính trang và x-default', 'Thêm hreflang cho trang này và x-default.'],
];
const WEIGHT = Object.fromEntries(CRITERIA.map(([id, , sev]) => [id, OVERRIDE[id] ?? BASE[sev]]));

const EU = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB UK'.split(' '));
const TLD_COUNTRY = { vn: 'VN', de: 'DE', fr: 'FR', jp: 'JP', kr: 'KR', cn: 'CN', tw: 'TW', th: 'TH', id: 'ID', sg: 'SG', my: 'MY',
  ph: 'PH', uk: 'GB', au: 'AU', nl: 'NL', es: 'ES', it: 'IT', pl: 'PL', se: 'SE', no: 'NO', dk: 'DK', fi: 'FI', at: 'AT',
  ch: 'CH', be: 'BE', pt: 'PT', ie: 'IE', cz: 'CZ', ru: 'RU', ua: 'UA', br: 'BR', in: 'IN', ca: 'CA', us: 'US' };
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'CCBot'];
const TRACKERS = /googletagmanager\.com|google-analytics\.com|connect\.facebook\.net|fbevents\.js|static\.hotjar\.com|clarity\.ms|analytics\.tiktok\.com|snap\.licdn\.com/i;
const CMP = /cookiebot|onetrust|cookieyes|consentmanager|didomi|iubenda|termly|quantcast|usercentrics|cookie-?consent|cookie-?banner|gdpr/i;
const SECRETS = [/AKIA[0-9A-Z]{16}/, /sk_live_[0-9a-zA-Z]{20,}/, /-----BEGIN (RSA |EC )?PRIVATE KEY-----/, /ghp_[0-9A-Za-z]{36}/,
  /sk-(proj-)?[A-Za-z0-9_-]{32,}/, /xox[bpas]-[0-9A-Za-z-]{20,}/];

// ---------- small HTML helpers (regex: the page is read as served, without a DOM) ----------
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'gi')) || [];
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m ? (m[2] ?? m[3] ?? m[4] ?? '') : null;
};
const meta = (html, key) => {
  for (const t of tags(html, 'meta')) {
    const n = (attr(t, 'name') || attr(t, 'property') || attr(t, 'http-equiv') || '').toLowerCase();
    if (n === key) return attr(t, 'content') ?? '';
  }
  return null;
};
const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
const strip = (s) => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const bodyText = (html) => strip(html.replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<head\b[\s\S]*?<\/head>/i, ' '));
const anchors = (html) => [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].map((m) => ({ tag: `<a${m[1]}>`, inner: m[2], href: attr(`<a${m[1]}>`, 'href') }));
const linkText = (a) => (strip(a.inner) + ' ' + (attr(a.tag, 'aria-label') || '') + ' ' + (attr(a.tag, 'title') || '') + ' '
  + (a.inner.match(/\balt\s*=\s*"([^"]*)"/i)?.[1] || '')).trim();

// ---------- language guess: script ranges, then stopwords ----------
const STOP = {
  vi: /[ăâđêôơư]|\b(của|và|các|những|được|không|cho|với|trong|này)\b/gi,
  en: /\b(the|and|of|to|is|for|with|you|your|this|that)\b/gi,
  fr: /\b(le|la|les|des|et|est|pour|avec|vous|une)\b/gi,
  de: /\b(der|die|das|und|ist|mit|für|sie|ein|nicht)\b/gi,
  es: /\b(el|los|las|y|es|para|con|una|por|que)\b/gi,
  pt: /\b(o|os|as|e|é|para|com|uma|não|que)\b/gi,
  it: /\b(il|lo|gli|e|è|per|con|una|non|che)\b/gi,
  nl: /\b(de|het|een|en|is|voor|met|niet|van|zijn)\b/gi,
  id: /\b(dan|yang|untuk|dengan|ini|itu|dari|tidak|anda|kami)\b/gi,
};
const SCRIPTS = [['ja', /[぀-ヿ]/g], ['ko', /[가-힯]/g], ['zh', /[一-鿿]/g], ['th', /[฀-๿]/g],
  ['ar', /[؀-ۿ]/g], ['ru', /[Ѐ-ӿ]/g], ['el', /[Ͱ-Ͽ]/g], ['he', /[֐-׿]/g], ['hi', /[ऀ-ॿ]/g]];
function guessLang(text) {
  const t = text.slice(0, 20000);
  if (t.length < 80) return null;
  for (const [code, re] of SCRIPTS) if ((t.match(re) || []).length > t.length * 0.15) return code;
  const scores = Object.entries(STOP).map(([k, re]) => [k, (t.match(re) || []).length]).sort((a, b) => b[1] - a[1]);
  const [[best, n], [, n2]] = scores;
  return n >= 8 && n >= n2 * 1.5 ? best : null;
}

// ---------- scoring (same rule as vimuse: na criteria are left out; empty group = no score) ----------
function score(results) {
  const cats = {};
  for (const [g] of GROUPS) {
    const rs = results.filter((r) => r.cat === g && (r.status === 'pass' || r.status === 'fail'));
    const t = rs.reduce((s, r) => s + WEIGHT[r.id], 0);
    const p = rs.filter((r) => r.status === 'pass').reduce((s, r) => s + WEIGHT[r.id], 0);
    cats[g] = t ? Math.round((100 * p) / t) : null;
  }
  let num = 0, den = 0;
  for (const [g, , w] of GROUPS) if (cats[g] !== null) { num += w * cats[g]; den += w; }
  const overall = den ? Math.round(num / den) : null;
  const critical = results.filter((r) => r.severity === 'critical' && r.status === 'fail').map((r) => r.id);
  return { cats, overall, critical };
}

// ---------- the audit ----------
const ms = () => Number(process.hrtime.bigint() / 1000000n);

async function audit(domain, opts = {}, deps = {}) {
  const fetch_ = deps.fetch || globalThis.fetch;
  const host = String(domain).toLowerCase();
  const get = async (url, o = {}) => {
    try {
      const r = await fetch_(url, { redirect: o.redirect || 'follow', headers: { 'user-agent': 'Mozilla/5.0 (compatible; uiux-webcheck/1.0)',
        'accept-language': opts.lang && opts.lang !== 'auto' ? opts.lang : 'vi,en;q=0.8', 'accept-encoding': 'gzip, br', ...(o.headers || {}) },
        method: o.method || 'GET', signal: AbortSignal.timeout(o.timeout || 8000) });
      const body = o.body === false ? '' : (await r.text()).slice(0, 3_000_000);
      return { ok: r.ok, status: r.status, url: r.url || url, headers: r.headers, body };
    } catch (e) { return { ok: false, status: 0, url, headers: new Headers(), body: '', error: String(e.message || e) }; }
  };
  const R = [];
  const put = (id, status, detail = '') => {
    const c = CRITERIA.find((x) => x[0] === id);
    R.push({ id, cat: c[1], severity: c[2], status, detail: String(detail) });
  };

  const t0 = ms();
  const home = await get(`https://${host}/`);
  const elapsed = ms() - t0;
  let page = home;
  if (!home.ok) { const h = await get(`http://${host}/`); if (h.ok) page = h; }
  if (!page.ok && !page.status) return { state: 'unreachable', host, error: home.error || 'no answer' };
  const html = page.body || '';
  const H = (k) => page.headers.get(k);
  const finalUrl = new URL(page.url || `https://${host}/`);
  const origin = finalUrl.origin;
  const isHttps = finalUrl.protocol === 'https:';
  const text = bodyText(html);
  const jsOnly = text.length < 200 && /<script\b/i.test(html);
  const links = anchors(html);
  const abs = (u) => { try { return new URL(decode(u), finalUrl); } catch { return null; } };
  const internal = links.map((a) => a.href && abs(a.href)).filter((u) => u && u.origin === origin && /^https?:$/.test(u.protocol)
    && !/\.(pdf|zip|jpg|png|webp|svg|mp4)$/i.test(u.pathname));
  const hay = links.map((a) => `${a.href || ''} ${linkText(a)}`.toLowerCase()).join('\n');
  const htmlLang = (tags(html, 'html')[0] && attr(tags(html, 'html')[0], 'lang')) || '';
  const pageLang = guessLang(text);

  // target: language from the text (or lang), country from the domain ending
  const tld = host.split('.').pop();
  const target = {
    lang: opts.lang && opts.lang !== 'auto' ? opts.lang : (pageLang || htmlLang.split('-')[0].toLowerCase() || 'en'),
    country: opts.country && opts.country !== 'auto' ? opts.country.toUpperCase()
      : (TLD_COUNTRY[tld] || (/-vn$/i.test(htmlLang) || pageLang === 'vi' || /^vi/i.test(htmlLang) ? 'VN' : '')),
  };
  const langAuto = !opts.lang || opts.lang === 'auto';

  // side requests in parallel
  const uniq = [...new Set(internal.map((u) => u.href.split('#')[0]))].filter((u) => u !== finalUrl.href).slice(0, 6);
  const iconHref = tags(html, 'link').map((t) => /\bicon\b/i.test(attr(t, 'rel') || '') && attr(t, 'href')).find(Boolean);
  const ogImage = meta(html, 'og:image');
  const [robots, sitemap, favicon, notFound, llms, httpHome, ogImg, ...linkRes] = await Promise.all([
    get(`${origin}/robots.txt`), get(`${origin}/sitemap.xml`, { timeout: 5000 }),
    iconHref ? Promise.resolve({ ok: true }) : get(`${origin}/favicon.ico`, { body: false }),
    get(`${origin}/__uiux-webcheck-${Date.now().toString(36)}-404`, { body: false }),
    get(`${origin}/llms.txt`), get(`http://${host}/`, { redirect: 'manual', body: false }),
    ogImage && abs(ogImage) ? get(abs(ogImage).href, { body: false }) : Promise.resolve(null),
    ...uniq.map((u) => get(u, { body: false, timeout: 6000 })),
  ]);
  const robotsTxt = robots.ok && !/<html/i.test(robots.body) ? robots.body : '';
  // robots.txt blocked or erroring (not a plain 404): the two robots checks are not measured
  const robotsUnknown = !robots.ok && robots.status !== 404 && robots.status !== 410;
  const dns = deps.resolveTxt || (async () => []);
  const txt = async (n) => { try { return (await dns(n)).map((r) => (Array.isArray(r) ? r.join('') : r)); } catch { return []; } };
  const [rootTxt, dmarcTxt, ...dkimTxt] = await Promise.all([txt(host.replace(/^www\./, '')), txt(`_dmarc.${host.replace(/^www\./, '')}`),
    ...['google', 'default', 'selector1', 'selector2', 'k1', 's1', 'mail', 'dkim'].map((s) => txt(`${s}._domainkey.${host.replace(/^www\./, '')}`))]);
  const mx = deps.resolveMx ? await deps.resolveMx(host.replace(/^www\./, '')).catch(() => []) : [];
  const certDays = isHttps && deps.certDays ? await deps.certDays(finalUrl.hostname).catch(() => null) : null;

  // --- Function
  put('f-status', page.ok && page.status < 300 ? 'pass' : 'fail', page.status);
  put('f-text', text.length >= 200 ? 'pass' : 'fail', text.length);
  if (!linkRes.length) put('f-links', 'na'); else {
    const bad = linkRes.filter((r) => !r.ok && !(r.status >= 300 && r.status < 400)).length;
    put('f-links', bad ? 'fail' : 'pass', `${bad}/${linkRes.length}`);
  }
  // only a 2xx/3xx answer is a wrong «not found»; 403/406/429/5xx means the probe was blocked: not measured
  if (notFound.status === 404 || notFound.status === 410) put('f-404', 'pass', notFound.status);
  else put('f-404', notFound.status >= 200 && notFound.status < 400 ? 'fail' : 'na', notFound.status);
  put('f-icon', iconHref || favicon.ok ? 'pass' : 'fail');

  // --- UX/UI
  const vp = meta(html, 'viewport');
  put('u-viewport', vp && /width\s*=\s*device-width/i.test(vp) ? 'pass' : 'fail');
  if (!vp) put('u-zoom', 'na'); else {
    const max = parseFloat(vp.match(/maximum-scale\s*=\s*([\d.]+)/i)?.[1] || '10');
    put('u-zoom', /user-scalable\s*=\s*(no|0)/i.test(vp) || max < 5 ? 'fail' : 'pass');
  }
  if (jsOnly) for (const id of ['u-h1', 'u-alt', 'u-names', 'u-landmarks', 'u-labels']) put(id, 'na'); else {
    put('u-h1', tags(html, 'h1').length ? 'pass' : 'fail');
    const imgs = tags(html, 'img');
    if (!imgs.length) put('u-alt', 'na'); else { const miss = imgs.filter((t) => attr(t, 'alt') === null).length; put('u-alt', miss ? 'fail' : 'pass', `${miss}/${imgs.length}`); }
    const unnamed = links.filter((a) => a.href && !linkText(a)).length;
    put('u-names', unnamed ? 'fail' : 'pass', `${unnamed}/${links.length}`);
    put('u-landmarks', /<(header|nav)\b|role=["'](banner|navigation)/i.test(html) && /<main\b|role=["']main/i.test(html) ? 'pass' : 'fail');
    const inputs = tags(html, 'input').filter((t) => !/^(hidden|submit|button|image|reset)$/i.test(attr(t, 'type') || 'text')).concat(tags(html, 'textarea'), tags(html, 'select'));
    if (!inputs.length) put('u-labels', 'na'); else {
      const fors = new Set(tags(html, 'label').map((t) => attr(t, 'for')).filter(Boolean));
      const ok = inputs.filter((t) => attr(t, 'aria-label') || attr(t, 'aria-labelledby') || attr(t, 'title') || (attr(t, 'id') && fors.has(attr(t, 'id')))).length;
      put('u-labels', ok === inputs.length ? 'pass' : 'fail', `${ok}/${inputs.length}`);
    }
  }

  // --- Business
  const title = strip(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '');
  const desc = (meta(html, 'description') || '').trim();
  put('b-title', title.length >= 10 && title.length <= 70 ? 'pass' : 'fail', title.length);
  put('b-desc', desc.length >= 50 && desc.length <= 170 ? 'pass' : 'fail', desc.length);
  const contact = /mailto:|tel:|zalo\.me|m\.me\/|wa\.me|lien-he|lienhe|contact|liên hệ|hotline/i.test(hay) || /(\+84|0)\d{9,10}\b|[\w.+-]+@[\w-]+\.[\w.]+/.test(text);
  if (jsOnly) put('b-contact', 'na'); else put('b-contact', contact ? 'pass' : 'fail');
  if (jsOnly) put('b-about', 'na'); else put('b-about', /about|gioi-thieu|gioithieu|giới thiệu|ve-chung-toi|về chúng tôi|company|uber-uns|qui-sommes/i.test(hay) ? 'pass' : 'fail');
  const ld = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  put('b-org', ld.some((s) => /"@type"\s*:\s*\[?\s*"(Organization|LocalBusiness|Corporation|Store|Product|WebSite|SoftwareApplication|Restaurant|[A-Za-z]*Business)"/.test(s))
    || /itemtype=["']https?:\/\/schema\.org\/(Organization|LocalBusiness|Product)/i.test(html) ? 'pass' : 'fail');

  // --- Legal
  const vn = target.country === 'VN', eu = EU.has(target.country);
  if (jsOnly) { put('l-privacy', 'na'); put('l-terms', 'na'); } else {
    put('l-privacy', /privacy|bao-mat|baomat|bảo mật|quyen-rieng-tu|quyền riêng tư|datenschutz|confidentialit/i.test(hay) ? 'pass' : 'fail');
    put('l-terms', /terms|dieu-khoan|dieukhoan|điều khoản|conditions|agb|cgu|legal/i.test(hay) ? 'pass' : 'fail');
  }
  const tracking = TRACKERS.test(html), cmp = CMP.test(html);
  put('l-cookie', tracking ? (cmp ? 'pass' : 'fail') : 'na');
  put('l-cookie-eu', eu && tracking ? (cmp ? 'pass' : 'fail') : 'na');
  if (vn) put('l-owner-vn', /mã số thuế|mst\b|ma-so-thue|giấy chứng nhận đăng ký|đăng ký kinh doanh|gcn ?đkkd|số đkkd|tax code/i.test(text) ? 'pass' : 'fail');
  else put('l-owner-vn', 'na');
  const shop = /add.to.cart|thêm vào giỏ|giỏ hàng|mua ngay|checkout|thanh toán|đặt hàng|\bcart\b|woocommerce|shopify|haravan|sapo/i.test(html);
  put('l-moit-vn', vn && shop ? (/online\.gov\.vn/i.test(html) ? 'pass' : 'fail') : 'na');
  if (/refund|hoan-tien|hoàn tiền|doi-tra|đổi trả|returns|return-policy|widerruf/i.test(hay)) put('l-refund', 'pass');
  else put('l-refund', shop ? 'fail' : 'na');
  if ((target.lang === 'vi' || pageLang === 'vi') && !jsOnly) {
    const hits = text.match(/\b(tốt nhất|số 1|số một|duy nhất|rẻ nhất|nhất việt nam|hàng đầu việt nam|đầu tiên và duy nhất)\b/gi) || [];
    put('l-ads-vn', hits.length ? 'fail' : 'pass', hits.slice(0, 3).join(', '));
  } else put('l-ads-vn', 'na');

  // --- SEO
  const robotsMeta = `${meta(html, 'robots') || ''} ${H('x-robots-tag') || ''}`;
  put('s-index', /noindex/i.test(robotsMeta) ? 'fail' : 'pass');
  const groups = robotsGroups(robotsTxt);
  const blocks = (ua) => { const g = groups.find((x) => x.agents.includes(ua.toLowerCase())) || groups.find((x) => x.agents.includes('*'));
    return !!g && g.disallow.some((p) => p === '/') && !g.allow.some((p) => p === '/' || p === '/$'); };
  if (robotsUnknown) put('s-robots', 'na', robots.status); else put('s-robots', blocks('*') || blocks('Googlebot') ? 'fail' : 'pass');
  put('s-canonical', tags(html, 'link').some((t) => /\bcanonical\b/i.test(attr(t, 'rel') || '')) ? 'pass' : 'fail');
  const smInRobots = /^\s*sitemap\s*:/im.test(robotsTxt);
  put('s-sitemap', smInRobots || (sitemap.ok && /<(urlset|sitemapindex)\b/i.test(sitemap.body)) ? 'pass' : 'fail');
  put('s-og', meta(html, 'og:title') !== null && ogImage ? 'pass' : 'fail');
  if (!ogImg) put('s-og-image', 'na'); else put('s-og-image', ogImg.ok && /^image\//i.test(ogImg.headers.get('content-type') || 'image/') ? 'pass' : 'fail');
  const blockedBots = AI_BOTS.filter((b) => groups.some((g) => g.agents.includes(b.toLowerCase()) && g.disallow.includes('/')));
  if (!robotsTxt) put('s-ai-bots', 'na'); else put('s-ai-bots', blockedBots.length ? 'fail' : 'pass', blockedBots.length);
  if (!llms.ok) put('s-llms', 'na'); else put('s-llms', /<html|<!doctype/i.test(llms.body.slice(0, 500)) ? 'fail' : 'pass');
  if (!ld.length) put('s-jsonld', 'na'); else {
    const good = ld.filter((s) => { try { JSON.parse(s.trim()); return true; } catch { return false; } }).length;
    put('s-jsonld', good === ld.length ? 'pass' : 'fail', `${good}/${ld.length}`);
  }

  // --- Speed
  put('p-time', elapsed <= 1200 ? 'pass' : 'fail', `${elapsed} ms`);
  // pages under 1 KB gain nothing from compression: not measured (example.com 577 B, info.cern.ch 646 B are «na» at vimuse)
  if (Buffer.byteLength(html) < 1024) put('p-compress', 'na'); else put('p-compress', /gzip|br|zstd|deflate/i.test(H('content-encoding') || '') ? 'pass' : 'fail');
  const kb = Math.round(Buffer.byteLength(html) / 1024);
  put('p-size', kb <= 500 ? 'pass' : 'fail', `${kb} KB`);
  const head = html.match(/<head\b[\s\S]*?<\/head>/i)?.[0] || '';
  const blocking = tags(head, 'script').filter((t) => attr(t, 'src') && attr(t, 'async') === null && attr(t, 'defer') === null && !/module/i.test(attr(t, 'type') || '')).length;
  put('p-blocking', blocking <= 3 ? 'pass' : 'fail', blocking);
  const imgs = tags(html, 'img');
  if (!imgs.length || jsOnly) put('p-dims', 'na'); else {
    const miss = imgs.filter((t) => attr(t, 'width') === null || attr(t, 'height') === null).length;
    put('p-dims', miss ? 'fail' : 'pass', `${miss}/${imgs.length}`);
  }
  const ext = new Set(tags(html, 'script').map((t) => attr(t, 'src') && abs(attr(t, 'src'))).filter((u) => u && u.hostname !== finalUrl.hostname).map((u) => u.hostname));
  put('p-hosts', ext.size <= 6 ? 'pass' : 'fail', ext.size);

  // --- Security
  put('x-https', isHttps ? 'pass' : 'fail');
  const loc = httpHome.headers.get('location') || '';
  put('x-redirect', httpHome.status >= 300 && httpHome.status < 400 && /^https:/i.test(loc) ? 'pass'
    : httpHome.url && /^https:/i.test(httpHome.url) ? 'pass' : 'fail');
  if (!isHttps) put('x-mixed', 'na'); else {
    const mixed = (html.match(/<(img|script|iframe|link|video|audio|source)\b[^>]*\s(src|href)\s*=\s*["']http:\/\//gi) || [])
      .filter((t) => !/^<a\b/i.test(t) && !(/^<link/i.test(t) && /rel=["']?(canonical|alternate)/i.test(t))).length;
    put('x-mixed', mixed ? 'fail' : 'pass', mixed);
  }
  const pw = /<input\b[^>]*type=["']?password/i.test(html);
  const forms = tags(html, 'form').filter((f) => pw || /^post$/i.test(attr(f, 'method') || ''));
  if (!pw && !forms.length) put('x-password', 'na');
  else put('x-password', !isHttps || forms.some((f) => /^http:\/\//i.test(attr(f, 'action') || '')) ? 'fail' : 'pass');
  if (!isHttps) put('x-hsts', 'na'); else put('x-hsts', H('strict-transport-security') ? 'pass' : 'fail');
  const cookies = typeof page.headers.getSetCookie === 'function' ? page.headers.getSetCookie() : (H('set-cookie') ? [H('set-cookie')] : []);
  if (!cookies.length) put('x-cookies', 'na'); else put('x-cookies', cookies.every((c) => /;\s*secure/i.test(c)) ? 'pass' : 'fail', cookies.length);
  put('x-nosniff', /nosniff/i.test(H('x-content-type-options') || '') ? 'pass' : 'fail');
  const csp = H('content-security-policy') || H('content-security-policy-report-only') || meta(html, 'content-security-policy') || '';
  put('x-frame', H('x-frame-options') || /frame-ancestors/i.test(csp) ? 'pass' : 'fail');
  put('x-csp', csp ? 'pass' : 'fail');
  put('x-referrer', H('referrer-policy') || meta(html, 'referrer') !== null ? 'pass' : 'fail');
  const leaks = SECRETS.filter((re) => re.test(html)).length;
  put('x-secrets', leaks ? 'fail' : 'pass', leaks);
  if (certDays === null) put('x-cert', 'na'); else put('x-cert', certDays > 14 ? 'pass' : 'fail', certDays);
  // a host that has no MX and no SPF does not send mail: the 3 email checks are not measured (info.cern.ch at vimuse)
  const spf = rootTxt.some((t) => /^v=spf1/i.test(t)), mailHost = spf || mx.length > 0;
  put('x-spf', !mailHost ? 'na' : spf ? 'pass' : 'fail');
  put('x-dmarc', !mailHost ? 'na' : dmarcTxt.some((t) => /^v=DMARC1/i.test(t)) ? 'pass' : 'fail');
  put('x-dkim', mailHost && dkimTxt.some((l) => l.some((t) => /v=DKIM1|k=rsa|p=/i.test(t))) ? 'pass' : 'na');
  put('x-version', /\d+\.\d+/.test(`${H('server') || ''} ${H('x-powered-by') || ''} ${H('x-aspnet-version') || ''}`) ? 'fail' : 'pass');

  // --- Language
  const validLang = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(htmlLang);
  put('g-lang', validLang ? 'pass' : 'fail', htmlLang);
  if (!validLang || !pageLang || jsOnly) put('g-match', 'na');
  else put('g-match', htmlLang.split('-')[0].toLowerCase() === pageLang ? 'pass' : 'fail', `${htmlLang}|${pageLang}`);
  if (langAuto || !pageLang) put('g-target', 'na'); else put('g-target', pageLang === target.lang ? 'pass' : 'fail', `${pageLang}|${target.lang}`);
  const charset = (H('content-type') || '').match(/charset=([\w-]+)/i)?.[1] || tags(html, 'meta').map((t) => attr(t, 'charset')).find(Boolean)
    || (meta(html, 'content-type') || '').match(/charset=([\w-]+)/i)?.[1] || '';
  put('g-charset', /^utf-?8$/i.test(charset) ? 'pass' : 'fail', charset.toLowerCase());
  const hl = tags(html, 'link').filter((t) => /\balternate\b/i.test(attr(t, 'rel') || '') && attr(t, 'hreflang'));
  if (!hl.length) put('g-hreflang', 'na');
  else put('g-hreflang', hl.some((t) => /x-default/i.test(attr(t, 'hreflang'))) && hl.some((t) => abs(attr(t, 'href') || '')?.href === finalUrl.href) ? 'pass' : 'fail');

  const s = score(R);
  return { state: 'ok', host, url: finalUrl.href, status: page.status, ms: elapsed, kb, jsOnly,
    target, targetAuto: { lang: langAuto, country: !opts.country || opts.country === 'auto' }, cert: certDays === null ? null : { daysLeft: certDays },
    ...s, results: R };
}

function robotsGroups(txt) {
  const out = []; let cur = null, lastUA = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim(); if (!line) continue;
    const m = line.match(/^([\w-]+)\s*:\s*(.*)$/); if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === 'user-agent') { if (!cur || !lastUA) out.push(cur = { agents: [], allow: [], disallow: [] }); cur.agents.push(v.toLowerCase()); lastUA = true; continue; }
    lastUA = false;
    if (!cur) continue;
    if (k === 'disallow' && v) cur.disallow.push(v);
    if (k === 'allow' && v) cur.allow.push(v);
  }
  return out;
}

module.exports = { audit, score, CRITERIA, GROUPS, WEIGHT, BASE, OVERRIDE, guessLang, robotsGroups };
