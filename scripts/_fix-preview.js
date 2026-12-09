const fs = require('fs');
process.chdir(__dirname + '/..');

let p = fs.readFileSync('preview/index.html', 'utf8');
let changed = 0;

// 1. 详情页删除「领取步骤」，换成领取说明
const oldSteps = `    <div class="sec-title">领取步骤</div>
    \${steps}`;
const newSteps = `    <div class="howto">
      <div class="howto-title">领取说明</div>
      <div class="howto-row"><i>1</i><span>选择收款网络，填写对应的钱包地址</span></div>
      <div class="howto-row"><i>2</i><span>提交后由项目方统一发放，预计 <b>24 小时内到账</b></span></div>
      <div class="howto-row"><i>3</i><span>网络和地址必须匹配，填错无法退回</span></div>
    </div>`;
if (p.includes(oldSteps)) { p = p.replace(oldSteps, newSteps); changed++; console.log('  OK 删除领取步骤'); }
else console.log('  WARN 领取步骤未匹配');

// 2. 按钮改文案
const oldBtn = `    <button class="btn primary" onclick="toast('跳转 Safari 打开官方页面')">去官方页面领取 ↗</button>
    <button class="btn \${it.claimed?'done':'secondary'}" id="claim-btn">
      \${it.claimed?'✓ 我已领取':'☑︎ 我已领取'}
    </button>`;
const newBtn = `    <button class="btn \${it.claimed?'done':'primary'}" id="claim-btn" onclick="toast('打开领取弹层：选网络 + 填地址')">
      \${it.claimed?'✓ 已提交领取':'立即领取 →'}
    </button>
    <div style="text-align:center;font-size:12px;color:var(--ink3);margin-top:12px">提交后预计 24 小时内到账</div>`;
if (p.includes(oldBtn)) { p = p.replace(oldBtn, newBtn); changed++; console.log('  OK 按钮改为立即领取'); }
else console.log('  WARN 按钮未匹配');

// 3. 移除不再使用的 stepIcons / steps 变量（保留也无害，但会报未使用）
p = p.replace("  const icons = ['🔗','👛','✅'];\n", '');
p = p.replace(/  const steps = it\.steps\.map\(\(raw,i\)=>\{[\s\S]*?\}\)\.join\(''\);\n\n/, '');

// 4. 加 howto 样式
if (!p.includes('.howto{')) {
  p = p.replace('.empty{text-align:center', `
.howto{background:#fff;border-radius:14px;padding:14px;border:1px solid var(--line);
       box-shadow:0 1px 3px rgba(20,27,56,.04);margin-top:16px}
.howto-title{font-size:13.5px;font-weight:800;margin-bottom:10px}
.howto-row{display:flex;gap:9px;align-items:flex-start;font-size:12.5px;color:var(--ink3);
           line-height:1.7;margin-bottom:6px}
.howto-row:last-child{margin-bottom:0}
.howto-row i{flex:0 0 18px;height:18px;border-radius:50%;background:#EEF1F8;color:var(--ink2);
             font-style:normal;font-size:11px;font-weight:700;display:grid;place-items:center;margin-top:1px}
.howto-row b{color:var(--ink2)}

.empty{text-align:center`);
  changed++;
  console.log('  OK 加 howto 样式');
}

fs.writeFileSync('preview/index.html', p, 'utf8');
console.log('改动项:', changed);
