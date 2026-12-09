const fs = require('fs');
process.chdir(__dirname + '/..');

// ---------- 1. iOS 模型加 totalReward ----------
let m = fs.readFileSync('ios/AirdropApp/Models.swift', 'utf8');
if (!m.includes('totalReward')) {
  const before = `struct Stats: Codable {
    var claimable: Int
    var maxReward: Double
    var totalToday: Int

    static let empty = Stats(claimable: 0, maxReward: 0, totalToday: 0)
}`;
  const after = `struct Stats: Codable {
    var claimable: Int
    var maxReward: Double
    /// 今日可领条目的预估上限累加（$40 + $40 + $25 = $105）
    var totalReward: Double?
    var totalToday: Int

    static let empty = Stats(claimable: 0, maxReward: 0, totalReward: 0, totalToday: 0)

    /// 顶部展示用：优先合计，旧数据没有 totalReward 时退回单条最高
    var total: Double { totalReward ?? maxReward }
}`;
  if (m.includes(before)) {
    m = m.replace(before, after);
    fs.writeFileSync('ios/AirdropApp/Models.swift', m, 'utf8');
    console.log('  OK Models.swift');
  } else {
    console.log('  WARN Models.swift 结构未匹配，跳过');
  }
} else {
  console.log('  - Models.swift 已存在 totalReward');
}

// ---------- 2. iOS 首页 banner ----------
let h = fs.readFileSync('ios/AirdropApp/Views/HomeView.swift', 'utf8');
const oldBanner = '        if model.stats.maxReward > 0 {\n            return "今日 \\(model.stats.claimable) 个可领，最高 $\\(Int(model.stats.maxReward))"\n        }';
const newBanner = '        if model.stats.total > 0 {\n            return "今日 \\(model.stats.claimable) 个可领，合计 $\\(Int(model.stats.total))"\n        }';
if (h.includes(oldBanner)) {
  h = h.replace(oldBanner, newBanner);
  fs.writeFileSync('ios/AirdropApp/Views/HomeView.swift', h, 'utf8');
  console.log('  OK HomeView.swift');
} else {
  console.log('  WARN HomeView.swift 未匹配');
}

// ---------- 3. 预览页 ----------
let p = fs.readFileSync('preview/index.html', 'utf8');
const oldCalc = 'const maxReward = live.length ? Math.max(...live.map(i=>Math.max(...(String(i.reward).match(/\\d+/g)||[0]).map(Number)))) : 0;';
const newCalc = 'const totalReward = live.reduce((s,i)=>s+Math.max(...(String(i.reward).match(/\\d+/g)||[0]).map(Number)),0);';
if (p.includes(oldCalc)) {
  p = p.replace(oldCalc, newCalc);
  console.log('  OK preview 计算');
} else {
  console.log('  WARN preview 计算未匹配');
}

const oldTxt = '今日 ${unclaimed} 个可领${maxReward>0?`，最高 $${maxReward}`:\'\'}';
const newTxt = '今日 ${unclaimed} 个可领${totalReward>0?`，合计 $${totalReward}`:\'\'}';
if (p.includes(oldTxt)) {
  p = p.replace(oldTxt, newTxt);
  console.log('  OK preview 文案');
} else {
  console.log('  WARN preview 文案未匹配');
}
fs.writeFileSync('preview/index.html', p, 'utf8');

console.log('done');
