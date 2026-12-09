const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

// ═════ 1. server.js：加 introEn / costEn
let s = fs.readFileSync('server.js', 'utf8');
let n = 0;

if (!s.includes('introEn')) {
  s = s.replace(
    "    intro: a.intro || '', cost: a.cost || '',",
    "    intro: a.intro || '', introEn: a.introEn || '',\n    cost: a.cost || '', costEn: a.costEn || '',"
  );
  n++;
}
if (!s.includes("introEn: String(pick('introEn'")) {
  s = s.replace(
    "    intro: String(pick('intro', '') || '').trim(),",
    "    intro: String(pick('intro', '') || '').trim(),\n    introEn: String(pick('introEn', '') || '').trim().slice(0, 120),"
  );
  s = s.replace(
    "    cost: String(pick('cost', '') || '').trim(),",
    "    cost: String(pick('cost', '') || '').trim(),\n    costEn: String(pick('costEn', '') || '').trim().slice(0, 60),"
  );
  n++;
}
fs.writeFileSync('server.js', s, 'utf8');
log(n > 0, 'server.js 加 introEn/costEn（' + n + ' 处）');

// ═════ 2. 前端 detail.js 按语言选
let d = fs.readFileSync('public/assets/detail.js', 'utf8');
const before = d;
d = d.replace(
  "${it.intro ? `<p class=\"intro\">${escapeHtml(it.intro)}</p>` : ''}",
  "${introText(it) ? `<p class=\"intro\">${escapeHtml(introText(it))}</p>` : ''}"
);
d = d.replace(
  "<div class=\"v\">${escapeHtml(it.cost || '0 Gas')}</div>",
  "<div class=\"v\">${escapeHtml(lang() === 'en' && it.costEn ? it.costEn : (it.cost || '0 Gas'))}</div>"
);
// 加辅助函数
if (!d.includes('function introText')) {
  d = d.replace(
    "  function render(it) {",
    "  function introText(it) {\n    return (lang() === 'en' && it.introEn) ? it.introEn : it.intro;\n  }\n\n  function render(it) {"
  );
}
if (d !== before) { fs.writeFileSync('public/assets/detail.js', d, 'utf8'); log(true, 'detail.js 已支持英文简介'); }
else log(false, 'detail.js 未匹配');

// ═════ 3. 后台表单加两个输入
let ah = fs.readFileSync('public/admin.html', 'utf8');
if (!ah.includes('f-intro-en')) {
  const anchor = `          <div class="bd-form-row">
            <label for="f-cost"><span>成本（Gas / 时间）</span></label>`;
  const block = `          <div class="bd-form-row">
            <label for="f-intro-en"><span>英文介绍（可选）</span><span class="count">英文界面显示</span></label>
            <input type="text" id="f-intro-en" maxlength="120" placeholder="zkBase is a ZK-Rollup L2 on Ethereum.">
          </div>

          <div class="bd-form-row">
            <label for="f-cost-en"><span>英文成本（可选）</span></label>
            <input type="text" id="f-cost-en" maxlength="60" placeholder="~0.0005 ETH Gas · 3 min">
          </div>

` + anchor;
  if (ah.includes(anchor)) { ah = ah.replace(anchor, block); fs.writeFileSync('public/admin.html', ah, 'utf8'); log(true, 'admin.html 加英文介绍/成本输入'); }
  else log(false, 'admin.html 锚点未匹配');
}

// ═════ 4. admin.js 提交与回填
let aj = fs.readFileSync('public/assets/admin.js', 'utf8');
if (!aj.includes('f-intro-en')) {
  aj = aj.replace(
    "      intro: $('f-intro').value.trim(),",
    "      intro: $('f-intro').value.trim(),\n      introEn: ($('f-intro-en') || {}).value ? $('f-intro-en').value.trim() : '',"
  );
  aj = aj.replace(
    "      cost: $('f-cost').value.trim(),",
    "      cost: $('f-cost').value.trim(),\n      costEn: ($('f-cost-en') || {}).value ? $('f-cost-en').value.trim() : '',"
  );
  aj = aj.replace(
    "    $('f-cost').value = item ? item.cost : '约 0.0005 ETH Gas · 3 分钟';",
    "    $('f-cost').value = item ? item.cost : '约 0.0005 ETH Gas · 3 分钟';\n    if ($('f-intro-en')) $('f-intro-en').value = item ? (item.introEn || '') : '';\n    if ($('f-cost-en')) $('f-cost-en').value = item ? (item.costEn || '') : '';"
  );
  fs.writeFileSync('public/assets/admin.js', aj, 'utf8');
  log(true, 'admin.js 已支持 introEn/costEn');
}

// ═════ 5. 语法
for (const f of ['server.js', 'public/assets/detail.js', 'public/assets/admin.js']) {
  try { new Function(fs.readFileSync(f, 'utf8').replace(/^#!.*\n/, '')); console.log('  ✓ ' + f); }
  catch (e) { console.log('  ✗ ' + f + ' -> ' + e.message); }
}
