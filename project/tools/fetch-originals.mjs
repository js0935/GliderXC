// fetch-originals.mjs — 從線上站台取回被硬連結污染的原始檔案（內容定址）
import fs from 'node:fs';
import crypto from 'node:crypto';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');

const BASE = 'https://gliderxc.com/_data';
const items = [
  { h: '9652a34f52fdd8a95efb', p: 'research/sc/game.json' },
  { h: '3b0b3705bda2345b6261', p: 'research/sc/accepted.json' },
  { h: '050e84a9b8a00c457e4d', p: 'research/sc/visual.json' },
  { h: 'fd854fa1150b306b07db', p: 'research/sc/map-descriptors.json' },
];

for (const it of items) {
  const url = `${BASE}/${it.h}/${it.p}`;
  try {
    const r = await fetch(url, { redirect: 'follow' });
    if (!r.ok) { console.log(`${it.p}  HTTP ${r.status}`); continue; }
    const buf = Buffer.from(await r.arrayBuffer());
    const h = sha256(buf).slice(0, 20);
    console.log(`${it.p.padEnd(28)} ${String(buf.length).padStart(7)} B  實際 ${h}  期望 ${it.h}  ${h === it.h ? 'OK' : '不符'}`);
    if (h === it.h) {
      const dir = `D:/GliderXC/site/_data/${it.h}/${it.p.split('/').slice(0, -1).join('/')}`;
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(`D:/GliderXC/site/_data/${it.h}/${it.p}`, buf);
    }
  } catch (e) { console.log(`${it.p}  失敗 ${e.message}`); }
}
