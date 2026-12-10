const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'public/assets/admin.js';
let a = fs.readFileSync(f, 'utf8');

// 用本地时区比较日期（firstOpenAt 是 UTC ISO，直接 slice 会有 8 小时偏差）
const oldPart = `      // 时间区间（按首次打开日期，含首尾两天）
      const day = String(d.firstOpenAt || '').slice(0, 10);
      if (f.from && day < f.from) return false;
      if (f.to && day > f.to) return false;`;

const newPart = `      // 时间区间（按首次打开的本地日期，含首尾两天）
      const day = localDay(d.firstOpenAt);
      if (f.from && (!day || day < f.from)) return false;
      if (f.to && (!day || day > f.to)) return false;`;

if (a.includes(oldPart)) {
  a = a.replace(oldPart, newPart);
  console.log('OK 时间比较改为本地时区');
} else {
  console.log('WARN 未匹配');
}

// 加 localDay 辅助
if (!a.includes('function localDay')) {
  a = a.replace('  function filteredDevices() {', `  /** ISO 时间 -> 本地 YYYY-MM-DD */
  function localDay(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    const p = (x) => String(x).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function filteredDevices() {`);
  console.log('OK 已加 localDay');
}

fs.writeFileSync(f, a, 'utf8');
try { new Function(a); console.log('  ✓ 语法通过'); } catch (e) { console.log('  ✗ ' + e.message); }
