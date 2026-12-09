// Kiểm themes/: 134 theme khớp với bộ dựng, mỗi theme có md + css, giấy phép MIT kèm theo, màu hợp lệ, chữ/nền đủ tương phản.
//   node tools/test-themes.js
const assert = require('assert'), fs = require('fs'), path = require('path'), cp = require('child_process');
const R = (p) => path.join(__dirname, '..', p);
const chk = cp.spawnSync('python3', [R('tools/build-themes.py'), '--check'], { encoding: 'utf8' });
assert.strictEqual(chk.status, 0, 'themes/ lệch: chạy lại python3 tools/build-themes.py --src <design-md>\n' + chk.stdout + chk.stderr);
const d = JSON.parse(fs.readFileSync(R('themes/index.json'), 'utf8'));
assert.strictEqual(d.total, 134, 'kho gốc có 134 DESIGN.md');
assert.strictEqual(d.themes.length, d.total);
assert.strictEqual(d.structured + d.themes.filter((t) => !t.structured).length, d.total);
assert.strictEqual(d.themes.filter((t) => !t.structured).length, 10, '10 tệp chỉ có văn bản');
assert.strictEqual(new Set(d.themes.map((t) => t.slug)).size, d.total, 'slug trùng');
const HEX = /^#[0-9a-f]{6}$/;
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
for (const t of d.themes) {
  for (const f of [`themes/md/${t.slug}.md`, `themes/css/${t.slug}.css`]) assert(fs.existsSync(R(f)), t.slug + ': thiếu ' + f);
  assert(fs.readFileSync(R(`themes/css/${t.slug}.css`), 'utf8').includes(`[data-theme-pack="${t.slug}"]`), t.slug + ': css sai bộ chọn');
  for (const k of ['bg', 'fg', 'accent', 'surface', 'border']) assert(HEX.test(t.semantic[k]), `${t.slug}: --t-${k} không phải màu hex: ${t.semantic[k]}`);
  for (const h of t.palette) assert(HEX.test(h), t.slug + ': màu lạ ' + h);
  assert(cr(t.semantic.bg, t.semantic.fg) >= 4.5, `${t.slug}: chữ/nền tương phản ${cr(t.semantic.bg, t.semantic.fg).toFixed(1)} < 4.5`);
  assert(['dark', 'light'].includes(t.mode), t.slug + ': mode lạ');
}
assert(fs.readFileSync(R('themes/LICENSE'), 'utf8').startsWith('MIT License'), 'thiếu giấy phép MIT của kho gốc');
assert(fs.existsSync(R('themes/SOURCE.md')), 'thiếu SOURCE.md');
const page = fs.readFileSync(R('themes/index.html'), 'utf8');
assert(page.includes('index.json'), 'trang themes không nạp index.json');
assert(!/innerHTML/.test(page), 'trang themes không được dùng innerHTML với dữ liệu từ kho gốc (chỉ textContent/DOM)');
assert(fs.readFileSync(R('aw.js'), 'utf8').includes("['themes/'"), 'trang chủ chưa có mục themes/');
const inferred = d.themes.filter((t) => t.inferred.length).length;
console.log(`test-themes: ok ${d.total} theme · ${d.structured} có dữ liệu cấu trúc · ${d.total - d.structured} từ văn bản · ${inferred} có màu suy đoán`);
