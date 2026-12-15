import fs from 'node:fs';
import c from 'node:crypto';
const S = 'D:/GliderXC/site';
const js = fs.readFileSync(S + '/assets/jogo-comum-j7IBJ6-F.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const get = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
for (const id of ['research/dulan', 'research/sc']) {
  const catP = S + '/_data/' + get(id).slice(0, 20) + '/catalog/' + id + '.json';
  const cat = JSON.parse(fs.readFileSync(catP, 'utf8'));
  console.log('---', id, JSON.stringify(cat.files));
  for (const [k, v] of Object.entries(cat.files)) {
    const f = S + '/_data/' + v + '/' + id + '/' + k;
    const ok = fs.existsSync(f);
    const h = ok ? c.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 20) : '-';
    console.log(' ', k.padEnd(24), 'cat=' + v, 'real=' + h, ok && h === v ? 'OK' : 'MISMATCH');
  }
}
