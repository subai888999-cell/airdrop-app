const fs = require('fs');
process.chdir(__dirname + '/..');
const f = 'scripts/_make-icon6.py';
let s = fs.readFileSync(f, 'utf8');

const oldBlock = "fill_mask = is_magenta.copy()\nfor _ in range(5):";
const newBlock = [
  '# 保护白色和黄色图案，外扩时不吃掉图案边缘',
  'bright = (r > 140) & (g > 140) & (b > 140)',
  'yellowish = (r > 170) & (g > 130) & (b < 110)',
  'protected = bright | yellowish',
  'fill_mask = is_magenta & ~protected',
  'for _ in range(4):',
].join('\n');

if (s.includes(oldBlock)) {
  s = s.replace(oldBlock, newBlock);
  s = s.replace(
    "    m2 |= np.roll(np.roll(fill_mask, dy, axis=0), dx, axis=1)\n    fill_mask = m2",
    "    m2 |= np.roll(np.roll(fill_mask, dy, axis=0), dx, axis=1)\n    fill_mask = m2 & ~protected"
  );
  fs.writeFileSync(f, s, 'utf8');
  console.log('OK 已加图案保护');
} else {
  console.log('WARN 未匹配');
}
