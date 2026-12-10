const { execSync } = require('child_process');
const path = require('path');
process.chdir(__dirname + '/..');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const tmp = path.join(process.env.TEMP, 'edge-rng-' + Date.now());
const out = (n) => path.join('D:\\空投APP制作\\shots', n);
const base = 'http://127.0.0.1:5178/admin?key=admin888&theme=light&page=devices';

function shot(name, url) {
  execSync(`"${EDGE}" --headless=new --disable-gpu --hide-scrollbars --force-prefers-reduced-motion --user-data-dir="${tmp}" --window-size=1440,720 --virtual-time-budget=4500 --screenshot="${out(name)}" "${url}"`, { stdio: 'ignore' });
}

const log = (m) => console.log('  ' + m);

log('设备总数:');
const devices = JSON.parse(require('fs').readFileSync('data/db.json', 'utf8')).devices;
devices.forEach((d) => log('  ' + d.model.padEnd(14) + d.firstOpenAt.slice(0, 10) + '  访问' + (d.visitCount || 1) + '次'));

shot('admin-devices.png', base);
log('已截图：全部');
