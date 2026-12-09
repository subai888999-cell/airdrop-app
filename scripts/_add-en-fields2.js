const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'public/admin.html';
let h = fs.readFileSync(f, 'utf8');

const anchor = `          <div>
            <label for="f-cost"><span>成本（Gas / 时间）</span></label>
            <input type="text" id="f-cost" placeholder="约 0.0005 ETH Gas · 3 分钟">`;

const block = `          <div>
            <label for="f-intro-en"><span>英文介绍（可选）</span></label>
            <input type="text" id="f-intro-en" maxlength="120" placeholder="zkBase is a ZK-Rollup L2 on Ethereum.">
          </div>
          </div>

          <div class="bd-form-row two">
          <div>
            <label for="f-cost-en"><span>英文成本（可选）</span></label>
            <input type="text" id="f-cost-en" maxlength="60" placeholder="~0.0005 ETH Gas · 3 min">
          </div>
` + anchor;

if (h.includes(anchor) && !h.includes('f-intro-en')) {
  h = h.replace(anchor, block);
  fs.writeFileSync(f, h, 'utf8');
  console.log('OK admin.html 已加英文介绍/成本输入');
} else {
  console.log('WARN 未插入（可能已存在）');
}

// 检查结构
const cnt = (h.match(/bd-form-row/g) || []).length;
console.log('  bd-form-row 数量:', cnt);
