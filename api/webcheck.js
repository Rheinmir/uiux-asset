// POST /api/webcheck {domain, lang?, country?} — chấm website 61 tiêu chí / 8 nhóm (engine: api/_webcheck.js).
// GET /api/webcheck?domain=… cũng được (để agent gọi). Không lưu tên miền hay báo cáo.
// An toàn: chỉ tên miền công khai; mỗi bước chuyển hướng đều phân giải DNS và chặn IP nội bộ (SSRF). 10 lượt/giờ/IP khi có Redis.
const dns = require('dns').promises;
const net = require('net');
const tls = require('tls');
const { audit } = require('./_webcheck');

function privateIp(ip) {
  if (net.isIPv4(ip)) {
    const n = ip.split('.').reduce((a, b) => a * 256 + +b, 0);
    return [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
      ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4]]
      .some(([b, m]) => (n >>> (32 - m)) === (b.split('.').reduce((a, x) => a * 256 + +x, 0) >>> (32 - m)));
  }
  const s = ip.toLowerCase();
  if (s.startsWith('::ffff:')) return privateIp(s.slice(7));
  return s === '::' || s === '::1' || /^f[cd]/.test(s) || /^fe[89ab]/.test(s) || /^ff/.test(s);
}

async function publicHost(host) {
  if (net.isIP(host)) return !privateIp(host);
  const addrs = await dns.lookup(host, { all: true }).catch(() => []);
  return addrs.length > 0 && addrs.every((a) => !privateIp(a.address));
}

// fetch that checks every redirect hop against private addresses
async function safeFetch(url, opts = {}) {
  let u = new URL(url);
  for (let hop = 0; hop < 6; hop++) {
    if (!/^https?:$/.test(u.protocol) || !(await publicHost(u.hostname))) throw new Error('blocked host');
    const r = await fetch(u, { ...opts, redirect: 'manual' });
    const loc = r.headers.get('location');
    if (r.status >= 300 && r.status < 400 && loc) {
      if (opts.redirect === 'manual') return r;
      u = new URL(loc, u); continue;
    }
    Object.defineProperty(r, 'url', { value: u.href });
    return r;
  }
  throw new Error('too many redirects');
}

const certDays = (host) => new Promise((done) => {
  const s = tls.connect({ host, port: 443, servername: host, timeout: 6000 }, () => {
    const c = s.getPeerCertificate(); s.end();
    done(c && c.valid_to ? Math.floor((Date.parse(c.valid_to) - Date.now()) / 86400e3) : null);
  });
  s.on('error', () => done(null)); s.on('timeout', () => { s.destroy(); done(null); });
});

function cleanDomain(v) {
  let s = String(v || '').trim().toLowerCase();
  if (!s || s.length > 253) return '';
  try { s = new URL(/^https?:\/\//.test(s) ? s : `https://${s}`).hostname; } catch { return ''; }
  return /^(?=.{1,253}$)([a-z0-9-]{1,63}\.)+[a-z]{2,63}$/.test(s) && !/\.(local|internal|lan|home|corp)$/.test(s) ? s : '';
}

async function limited(ip) {
  try {
    const { pipe } = require('./_redis');
    const k = `webcheck:${ip}:${Math.floor(Date.now() / 3600e3)}`;
    const [n] = await pipe([['INCR', k], ['EXPIRE', k, 3700]]);
    return n > 10;
  } catch { return false; }
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.setHeader('Access-Control-Allow-Headers', 'content-type'); return res.status(204).end(); }
  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const q = req.method === 'GET' ? req.query || {} : body;
  if (req.method === 'GET' && q.criteria !== undefined) {   // the method itself: groups, criteria, weights (for the page and for agents)
    const { CRITERIA, GROUPS, WEIGHT } = require('./_webcheck');
    return res.json({ groups: GROUPS.map(([id, name, w]) => ({ id, name, weight: w })),
      criteria: CRITERIA.map(([id, cat, severity, title, fix]) => ({ id, cat, severity, weight: WEIGHT[id], title, fix })) });
  }
  const domain = cleanDomain(q.domain);
  if (!domain) return res.status(400).json({ error: 'Tên miền không hợp lệ', hint: 'POST /api/webcheck {"domain":"vidu.vn","lang":"auto","country":"auto"}' });
  const lang = /^([a-z]{2,3}|auto)$/.test(String(q.lang || 'auto')) ? String(q.lang || 'auto') : 'auto';
  const country = /^([A-Za-z]{2}|auto)$/.test(String(q.country || 'auto')) ? String(q.country || 'auto') : 'auto';
  const ip = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim() || 'local';
  if (await limited(ip)) return res.status(429).json({ error: 'Quá 10 lượt mỗi giờ, thử lại sau.' });
  if (!(await publicHost(domain))) return res.status(400).json({ error: 'Tên miền không phân giải ra địa chỉ công khai' });
  try {
    const report = await audit(domain, { lang, country }, { fetch: safeFetch, resolveTxt: (n) => dns.resolveTxt(n), resolveMx: (n) => dns.resolveMx(n), certDays });
    if (report.state !== 'ok') return res.status(502).json({ error: 'Không mở được trang chủ', report });
    res.json({ report });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
};
module.exports.config = { maxDuration: 30 };
module.exports.cleanDomain = cleanDomain;
module.exports.privateIp = privateIp;
