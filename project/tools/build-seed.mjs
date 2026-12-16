// build-seed.mjs — rebuild the Release seed tarball source from site/_data
// Includes: every catalog/**/*.json, research/sc (deployment + regions/queimado + days),
//           research/dulan/days/2026-09-16 (shared day payload), models, research/datunshan catalogs
import fs from "node:fs";
import path from "node:path";

const ROOT = "D:/GliderXC";
const DATA = `${ROOT}/site/_data`;
const SEED = `${ROOT}/build/seed`;
const ASSETS = `${ROOT}/site/assets`;
const bundle = fs.readdirSync(ASSETS).find((f) => /^jogo-comum-.*\.js$/.test(f));
const js = fs.readFileSync(`${ASSETS}/${bundle}`, "utf8");
const dt = {};
for (const m of js.match(/Dt=\{([^}]*)\}/)[1].matchAll(/[`"]([^`"]+)[`"]:\s*`([0-9a-f]{64})`/g)) dt[m[1]] = m[2];

fs.rmSync(SEED, { recursive: true, force: true });
let total = 0, files = 0;
const put = (hash20, rel, src) => {
  const dst = `${SEED}/${hash20}/${rel}`;
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (!fs.existsSync(dst)) { fs.copyFileSync(src, dst); total += fs.statSync(src).size; files++; }
};

// 1) all catalog JSON
for (const h of fs.readdirSync(DATA)) {
  const cdir = `${DATA}/${h}/catalog`;
  if (!fs.existsSync(cdir)) continue;
  const walk = (d, rel) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const q = path.join(d, e.name), r = rel ? rel + "/" + e.name : e.name;
      if (e.isDirectory()) walk(q, r); else put(h, "catalog/" + r, q);
    }
  };
  walk(cdir, "");
}

// 1b) top-level manifests (replay/regional data roots)
for (const h of fs.readdirSync(DATA)) {
  const mp = `${DATA}/${h}/manifest.json`;
  if (fs.existsSync(mp)) put(h, "manifest.json", mp);
}

// 1c) models dirs (any hash dir containing models/)
for (const h of fs.readdirSync(DATA)) {
  const md = `${DATA}/${h}/models`;
  if (!fs.existsSync(md)) continue;
  const walkM = (d, rel) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const q = path.join(d, e.name), r = rel ? rel + "/" + e.name : e.name;
      if (e.isDirectory()) walkM(q, r); else put(h, "models/" + r, q);
    }
  };
  walkM(md, "");
}

// 2) buckets whose contents we ship
const want = ["research/sc", "research/sc/regions/queimado", "regions/queimado", "research/sc/days/2026-09-16", "research/dulan/days/2026-09-16"];
for (const key of Object.keys(dt)) if (/^models\//.test(key)) want.push(key);
for (const bucket of want) {
  const th = dt[bucket];
  if (!th) continue;
  const catPath = `${DATA}/${th.slice(0, 20)}/catalog/${bucket}.json`;
  if (!fs.existsSync(catPath)) continue;
  const cat = JSON.parse(fs.readFileSync(catPath, "utf8"));
  for (const rel of Object.keys(cat.files || {})) {
    if (rel.startsWith("world/ar/") && bucket !== "regions/queimado") continue;
    const h = cat.files[rel];
    const src = `${DATA}/${h}/${bucket}/${rel}`;
    if (fs.existsSync(src)) put(h, `${bucket}/${rel}`, src);
  }
}

// 3) day payload whole bucket (weather + air; catalog only lists package.json)
{
  const dayKey = "research/dulan/days/2026-09-16";
  const catPath = `${DATA}/${(dt[dayKey] || "").slice(0, 20)}/catalog/${dayKey}.json`;
  let pkgHash = null;
  if (fs.existsSync(catPath)) {
    const c = JSON.parse(fs.readFileSync(catPath, "utf8"));
    pkgHash = c.files && c.files["package.json"];
  }
  const d = pkgHash ? `${DATA}/${pkgHash}/${dayKey}` : "";
  if (pkgHash && fs.existsSync(d)) {
    const walk = (dd, rel) => {
      for (const e of fs.readdirSync(dd, { withFileTypes: true })) {
        const q = path.join(dd, e.name), r = rel ? rel + "/" + e.name : e.name;
        if (e.isDirectory()) walk(q, r); else put(pkgHash, `${dayKey}/${r}`, q);
      }
    };
    walk(d, "");
  } else {
    console.log("dulan day payload missing:", d);
  }
}

console.log(`seed files: ${files}  size MB: ${(total / 1048576).toFixed(1)}`);
