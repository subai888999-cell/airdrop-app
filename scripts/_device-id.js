const fs = require('fs');
process.chdir(__dirname + '/..');
const log = (ok, m) => console.log('  ' + (ok ? 'OK  ' : 'WARN ') + m);

// ═════════ 1. common.js：设备 ID + 上报带 ID
let c = fs.readFileSync('public/assets/common.js', 'utf8');
let n = 0;

// 设备 ID 生成
if (!c.includes('function deviceId')) {
  const fn = [
    '  /** 稳定的设备标识：同一浏览器只生成一次，清了缓存才变 */',
    '  function deviceId() {',
    "    const KEY = 'airdrop_device_id';",
    '    let id = null;',
    "    try { id = localStorage.getItem(KEY); } catch (e) { /* ignore */ }",
    '    if (!id) {',
    "      id = 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);",
    "      try { localStorage.setItem(KEY, id); } catch (e) { /* ignore */ }",
    '    }',
    '    return id;',
    '  }',
    '',
    '',
  ].join('\n');
  c = c.replace('  async function reportVisitOnce() {', fn + '  async function reportVisitOnce() {');
  n++;
}

// 上报 body 加 deviceId
const oldBody = `        body: JSON.stringify(info),`;
const newBody = `        body: JSON.stringify(Object.assign({ deviceId: deviceId() }, info)),`;
if (c.includes(oldBody)) { c = c.replace(oldBody, newBody); n++; }

// 导出
c = c.replace('lang, setLang, t, applyI18n, DICT, updateLangToggle,',
              'lang, setLang, t, applyI18n, DICT, updateLangToggle, deviceId,');

fs.writeFileSync('public/assets/common.js', c, 'utf8');
log(n >= 2, 'common.js 修改 ' + n + ' 处');

// ═════════ 2. iOS：上报带 identifierForVendor
let api = fs.readFileSync('ios/AirdropApp/APIClient.swift', 'utf8');
if (api.includes('func reportVisit(model: String, os: String)')) {
  api = api.replace(
    'func reportVisit(model: String, os: String) async throws {',
    'func reportVisit(model: String, os: String, deviceId: String) async throws {'
  );
  // body 里加 deviceId
  api = api.replace(
    /body: \[\s*"model": model,/,
    'body: ["deviceId": deviceId, "model": model,'
  );
  fs.writeFileSync('ios/AirdropApp/APIClient.swift', api, 'utf8');
  log(true, 'APIClient.swift 已加 deviceId 参数');
} else log(false, 'APIClient.swift reportVisit 签名未匹配');

// AirdropApp.swift 传参
let app = fs.readFileSync('ios/AirdropApp/AirdropApp.swift', 'utf8');
if (app.includes('DeviceInfo.osName)')) {
  app = app.replace(
    'try await APIClient.shared.reportVisit(model: DeviceInfo.modelName, os: DeviceInfo.osName)',
    'try await APIClient.shared.reportVisit(\n                model: DeviceInfo.modelName,\n                os: DeviceInfo.osName,\n                deviceId: UIDevice.current.identifierForVendor?.uuidString ?? ""\n            )'
  );
  fs.writeFileSync('ios/AirdropApp/AirdropApp.swift', app, 'utf8');
  log(true, 'AirdropApp.swift 已传 identifierForVendor');
} else log(false, 'AirdropApp.swift 调用未匹配');

// ═════════ 3. 语法
try { new Function(fs.readFileSync('public/assets/common.js', 'utf8')); console.log('  ✓ common.js'); }
catch (e) { console.log('  ✗ common.js -> ' + e.message); }
