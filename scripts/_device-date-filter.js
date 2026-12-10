const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

let a = fs.readFileSync('public/assets/admin.js', 'utf8');
let n = 0;

// ═════════ 1. filteredDevices 加时间区间
const oldFilter = `      if (f.reg === 'yes' && !d.registered) return false;
      if (f.reg === 'no' && d.registered) return false;
      return true;`;

const newFilter = `      if (f.reg === 'yes' && !d.registered) return false;
      if (f.reg === 'no' && d.registered) return false;
      // 时间区间（按首次打开日期，含首尾两天）
      const day = String(d.firstOpenAt || '').slice(0, 10);
      if (f.from && day < f.from) return false;
      if (f.to && day > f.to) return false;
      return true;`;

if (a.includes(oldFilter)) { a = a.replace(oldFilter, newFilter); n++; }
else log(false, 'filteredDevices 未匹配');

// ═════════ 2. 筛选区加日期输入 + 快捷按钮
const oldFilters = `          <div class="bd-field"><label>注册状态</label>
            <select id="d-reg">
              <option value="">全部</option>
              <option value="yes">已注册</option>
              <option value="no">未注册</option>
            </select></div>
          <div class="bd-filter-actions">
            <button class="bd-btn" id="d-reset">重置</button>
            <button class="bd-btn primary" id="d-search">查询</button>
          </div>`;

const newFilters = `          <div class="bd-field"><label>注册状态</label>
            <select id="d-reg">
              <option value="">全部</option>
              <option value="yes">已注册</option>
              <option value="no">未注册</option>
            </select></div>
          <div class="bd-field"><label>首次打开</label>
            <div style="display:flex;align-items:center;gap:6px">
              <input type="date" id="d-from" value="\${escapeHtml(state.filters.dev.from || '')}" style="min-width:135px">
              <span style="color:var(--bd-text-3);font-size:12px">至</span>
              <input type="date" id="d-to" value="\${escapeHtml(state.filters.dev.to || '')}" style="min-width:135px">
            </div></div>
          <div class="bd-field"><label>快捷</label>
            <div style="display:flex;gap:6px">
              <button class="bd-btn sm" data-range="today">今天</button>
              <button class="bd-btn sm" data-range="7">近 7 天</button>
              <button class="bd-btn sm" data-range="30">近 30 天</button>
              <button class="bd-btn sm" data-range="all">全部</button>
            </div></div>
          <div class="bd-filter-actions">
            <button class="bd-btn" id="d-reset">重置</button>
            <button class="bd-btn primary" id="d-search">查询</button>
          </div>`;

if (a.includes(oldFilters)) { a = a.replace(oldFilters, newFilters); n++; }
else log(false, '筛选区未匹配');

// ═════════ 3. 表头增加「最后活跃」「访问次数」
const oldHead = `<th>机型</th><th>系统</th><th>IP</th><th>地区</th><th>首次打开</th><th>注册状态</th><th>操作</th>`;
const newHead = `<th>机型</th><th>系统</th><th>IP</th><th>地区</th><th>首次打开</th><th>最后活跃</th><th class="num">访问</th><th>注册状态</th><th>操作</th>`;
if (a.includes(oldHead)) { a = a.replace(oldHead, newHead); n++; }
else log(false, '表头未匹配');

// ═════════ 4. 表格行加对应单元格
const oldRow = `        <td class="num">\${escapeHtml((d.firstOpenAt || '').slice(0, 19).replace('T', ' '))}</td>
        <td>\${d.registered`;
const newRow = `        <td class="num">\${escapeHtml((d.firstOpenAt || '').slice(0, 19).replace('T', ' '))}</td>
        <td class="num">\${escapeHtml((d.lastSeenAt || d.firstOpenAt || '').slice(0, 19).replace('T', ' '))}</td>
        <td class="num">\${d.visitCount || 1}</td>
        <td>\${d.registered`;
if (a.includes(oldRow)) { a = a.replace(oldRow, newRow); n++; }
else log(false, '表格行未匹配');

// ═════════ 5. 空行 colspan 修正
a = a.replace('colspan="7" class="empty-row">还没有设备上报',
              'colspan="9" class="empty-row">该时间区间内没有设备上报');

// ═════════ 6. 统计文案
const oldStat = `<div class="head">设备数据 <span style="color:var(--bd-text-2);font-weight:400;font-size:12.5px">共 \${list.length} 台 · 不采集定位/通讯录/相册/设备唯一标识</span></div>`;
const newStat = `<div class="head">设备数据 <span style="color:var(--bd-text-2);font-weight:400;font-size:12.5px">\${rangeLabel(state.filters.dev)} 共 \${list.length} 台</span></div>`;
if (a.includes(oldStat)) { a = a.replace(oldStat, newStat); n++; }
else log(false, '统计文案未匹配');

// ═════════ 7. 事件绑定：日期 + 快捷
const oldBind = `    $('d-search').addEventListener('click', () => {
      state.filters.dev = { kw: $('d-kw').value.trim(), reg: $('d-reg').value };
      state.pager.devices = 1;
      render();
    });`;

const newBind = `    $('d-search').addEventListener('click', () => {
      state.filters.dev = {
        kw: $('d-kw').value.trim(),
        reg: $('d-reg').value,
        from: ($('d-from') || {}).value || '',
        to: ($('d-to') || {}).value || '',
      };
      state.pager.devices = 1;
      render();
    });

    // 快捷时间区间
    pageEl.querySelectorAll('[data-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const r = btn.getAttribute('data-range');
        const today = new Date();
        const fmt = (dt) => {
          const p = (x) => String(x).padStart(2, '0');
          return dt.getFullYear() + '-' + p(dt.getMonth() + 1) + '-' + p(dt.getDate());
        };
        let from = '', to = '';
        if (r === 'today') {
          from = to = fmt(today);
        } else if (r === '7' || r === '30') {
          const d0 = new Date(today);
          d0.setDate(d0.getDate() - (Number(r) - 1));
          from = fmt(d0);
          to = fmt(today);
        }
        state.filters.dev = {
          ...state.filters.dev,
          from, to,
        };
        state.pager.devices = 1;
        render();
      });
    });

    ['d-from', 'd-to'].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener('change', () => $('d-search').click());
    });`;

if (a.includes(oldBind)) { a = a.replace(oldBind, newBind); n++; }
else log(false, '事件绑定未匹配');

// ═════════ 8. rangeLabel 辅助函数
if (!a.includes('function rangeLabel')) {
  a = a.replace('  function renderDevices() {', `  function rangeLabel(f) {
    if (!f || (!f.from && !f.to)) return '全部时间 ·';
    if (f.from && f.to && f.from === f.to) return f.from + ' ·';
    return (f.from || '最早') + ' 至 ' + (f.to || '今天') + ' ·';
  }

  function renderDevices() {`);
  n++;
}

fs.writeFileSync('public/assets/admin.js', a, 'utf8');
log(n >= 5, 'admin.js 修改 ' + n + ' 处');

try { new Function(a); console.log('  ✓ admin.js 语法通过'); }
catch (e) { console.log('  ✗ admin.js -> ' + e.message); }
