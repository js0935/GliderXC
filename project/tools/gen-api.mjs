// gen-api.mjs — 用當日模型的 7 位選手，產生離線版的排行榜 API 回應
// 給 Java 層：/api/placar* → assets/site/_api/placar.json
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const OUT = `${SITE}/_api`;
const js = fs.readFileSync(`${SITE}/assets/jogo-comum-CwYuAyj0.js`, 'utf8');
const dt = {};
for (const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(',')) {
  const m = pair.match(/^\s*[`"]([^`"]+)[`"]\s*:\s*[`"]([0-9a-f]{64})[`"]\s*$/);
  if (m) dt[m[1]] = m[2];
}
const H20 = h => h.slice(0, 20);
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dt['base'])}/catalog/base.json`, 'utf8')).files;
const model = JSON.parse(fs.readFileSync(
  `${DATA}/${cat['models/2026-09-16/model.json']}/models/2026-09-16/model.json`, 'utf8'));

const PHYS = 'd2cc21ca5278';
const pilots = model.pilots.map(p => ({
  name: p.name,
  time: Math.max(1, Math.round(p.landing - p.takeoff)),
  color: p.color,
  glider: p.glider,
  distanceKm: p.distanceKm,
  maxAltitude: p.maxAltitude
})).sort((a, b) => a.time - b.time);

const placar = { ok: true, version: PHYS, total: pilots.length, top: pilots };
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(`${OUT}/placar.json`, JSON.stringify(placar));
console.log('placar.json', pilots.length, '筆', (JSON.stringify(placar).length / 1024).toFixed(1), 'KB');
console.log('最快：', pilots[0].name, pilots[0].time + 's');

// 週挑戰（離線版：本日最佳三筆）
const semana = {
  ok: true,
  version: PHYS,
  categoria: 'absoluto',
  titulo: '本日最佳',
  fim: 1789583269,
  top: pilots.slice(0, 3)
};
fs.writeFileSync(`${OUT}/semana.json`, JSON.stringify(semana));
console.log('semana.json 完成');
