const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

let m = fs.readFileSync('public/assets/my.js', 'utf8');
let n = 0;

// ─────────── 1. 推送说明整段中文 → 走 i18n
const oldNote = /  function visitNoteHTML\(\) \{[\s\S]*?\n  \}/;
const newNote = [
  '  function visitNoteHTML() {',
  '    return `',
  '      <div class="my-note">',
  "        <b>${t('my.pushNote')}</b><br>",
  "        ${t('my.pushNoteBody')}",
  '      </div>`;',
  '  }',
].join('\n');

if (oldNote.test(m)) { m = m.replace(oldNote, newNote); n++; log(true, '推送说明已 i18n'); }
else log(false, '推送说明未匹配');

// ─────────── 2. 通用链接标签：英文模式下中文标签替换成 Download
const oldLabel = "    const label = state.settings.linkLabel || '官方下载链接';";
const newLabel = [
  "    let label = state.settings.linkLabel || t('my.download');",
  "    if (lang() === 'en' && /[\\u4e00-\\u9fa5]/.test(label)) label = t('my.download');",
].join('\n');

if (m.includes(oldLabel)) { m = m.replace(oldLabel, newLabel); n++; log(true, '链接标签已本地化'); }
else log(false, '链接标签未匹配 (' + (m.match(/const label = state\.settings[^\n]*/) || ['无'])[0] + ')');

fs.writeFileSync('public/assets/my.js', m, 'utf8');

// ─────────── 3. 补字典键 my.download
let c = fs.readFileSync('public/assets/common.js', 'utf8');
if (!c.includes("'my.download'")) {
  c = c.replace("      'my.noLink': '链接暂未设置',", "      'my.noLink': '链接暂未设置',\n      'my.download': '官方下载链接',");
  c = c.replace("      'my.noLink': 'No link yet',", "      'my.noLink': 'No link yet',\n      'my.download': 'Download',");
  fs.writeFileSync('public/assets/common.js', c, 'utf8');
  log(true, '已补 my.download');
}

// ─────────── 4. 语法
for (const f of ['my.js', 'common.js']) {
  try { new Function(fs.readFileSync('public/assets/' + f, 'utf8')); console.log('  ✓ ' + f); }
  catch (e) { console.log('  ✗ ' + f + ' -> ' + e.message); }
}
