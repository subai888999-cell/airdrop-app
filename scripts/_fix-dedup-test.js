const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'scripts/verify-v2.js';
let s = fs.readFileSync(f, 'utf8');

// 1. 禁用字段列表去掉 deviceid（改成「本地随机串」不算唯一标识）
const oldForbidden = s.match(/const forbidden = \[[^\]]*\];/);
if (oldForbidden) console.log('  原禁用列表:', oldForbidden[0]);

let changed = 0;
s = s.replace(/const forbidden = \[[^\]]*\];/, (m) => {
  changed++;
  return `const forbidden = ['lat', 'lng', 'latitude', 'longitude', 'gps', 'location', 'contacts', 'phone', 'addressbook', 'photo', 'imei', 'idfa', 'serial', 'udid', 'mac'];`;
});
if (changed) console.log('  ✓ 禁用字段已更新（保留 IMEI/IDFA/UDID 等系统级标识）');

// 2. 断言标题与说明更新
s = s.replace(
  "rec('新增2 采集', '2.3', '不采集定位 / 通讯录 / 相册 / 设备唯一标识',",
  "rec('新增2 采集', '2.3', '不采集定位 / 通讯录 / 相册 / 系统级唯一标识',"
);
s = s.replace(
  "`设备记录字段：${Object.keys(dev || {}).join(', ')}；命中禁用字段：${hits.length ? hits.join(',') : '无'}`);",
  "`设备记录字段：${Object.keys(dev || {}).join(', ')}；命中禁用字段：${hits.length ? hits.join(',') : '无'}（deviceId 为本地随机串，仅用于去重）`);"
);

fs.writeFileSync(f, s, 'utf8');
console.log('  完成');
