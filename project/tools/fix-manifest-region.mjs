// fix-manifest-region.mjs — manifest.region 要跟 wl.assets.region 一致
import fs from 'node:fs';
const P = 'D:/GliderXC/site/_data/ee864532555238e0c644/manifest.json';
const man = JSON.parse(fs.readFileSync(P, 'utf8'));
console.log('before:', JSON.stringify(man.region));
man.region = { id: 'queimado', name: '賽嘉飛行場', path: 'research/sintetico/regions/queimado' };
if (Array.isArray(man.regions)) {
  const hit = man.regions.find(r => r.id === 'queimado');
  if (hit) {
    hit.path = 'research/sintetico/regions/queimado';
    hit.name = '賽嘉飛行場';
    console.log('regions[queimado] 已同步');
  }
}
fs.writeFileSync(P, JSON.stringify(man));
console.log('after:', JSON.stringify(man.region));
