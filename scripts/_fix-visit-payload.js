const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'ios/AirdropApp/APIClient.swift';
let s = fs.readFileSync(f, 'utf8');
let n = 0;

// VisitPayload 加 deviceId
if (!s.includes('let deviceId: String')) {
  s = s.replace(
    `        let model: String
        let os: String
        let platform: String`,
    `        let deviceId: String
        let model: String
        let os: String
        let platform: String`
  );
  n++;
}

// 构造时传入
if (s.includes('VisitPayload(model: model, os: os, platform: "ios")')) {
  s = s.replace(
    'VisitPayload(model: model, os: os, platform: "ios")',
    'VisitPayload(deviceId: deviceId, model: model, os: os, platform: "ios")'
  );
  n++;
}

fs.writeFileSync(f, s, 'utf8');
console.log('  修改', n, '处');
