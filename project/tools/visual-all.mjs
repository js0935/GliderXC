// visual-all.mjs — run the visual layer steps for every site in a tree
// usage: node build/visual-all.mjs <rootDir>
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(process.argv[2] || "D:/GliderXC-verify2");
const SITE = path.join(ROOT, "site");
const DATA = path.join(SITE, "_data");
const b = fs.readdirSync(path.join(SITE, "assets")).find((f) => /^jogo-comum-.*\.js$/.test(f));
const js = fs.readFileSync(path.join(SITE, "assets", b), "utf8");
const dt = {};
for (const m of js.match(/Dt=\{([^}]*)\}/)[1].matchAll(/[`"]([^`"]+)[`"]:\s*`([0-9a-f]{64})`/g)) dt[m[1]] = m[2];

const sites = Object.keys(dt)
  .filter((k) => /^research\/[a-z0-9-]+\/regions\/[a-z0-9-]+$/.test(k))
  .map((k) => k.split("/")[1])
  .filter((s, i, a) => a.indexOf(s) === i && s !== "sc" && s !== "sintetico");

const cat = (k) => JSON.parse(fs.readFileSync(path.join(DATA, dt[k].slice(0, 20), "catalog", `${k}.json`), "utf8"));
const tools = path.join(ROOT, "project", "tools");

for (const site of sites) {
  const topKey = `research/${site}`;
  const regKey = `${topKey}/regions/${site}`;
  const top = cat(topKey), reg = cat(regKey);
  const out = path.join(ROOT, "build", "visual-src", site);
  fs.rmSync(out, { recursive: true, force: true });
  const copy = (logical, rel) => {
    const h = rel ? reg.files[rel] : top.files[logical];
    if (!h) return;
    const key = rel ? regKey : topKey;
    const src = path.join(DATA, h, key, rel ?? logical);
    const dst = path.join(out, rel ?? logical);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  };
  copy("accepted.json"); copy("height.bin", "height.bin"); copy("region.json", "region.json"); copy("landcover.bin", "landcover.bin");
  for (const rel of Object.keys(reg.files)) if (rel.startsWith("world/tiles/") || rel === "world/distant.json" || rel === "world/overview.bin" || rel === "world/fino/fino.json") copy(null, rel);

  const vout = path.join(ROOT, "build", "visual-out", site);
  fs.rmSync(vout, { recursive: true, force: true });
  execFileSync("node", [path.join(tools, "gen-site-visual-tiles.mjs"), out, vout], { stdio: "pipe" });
  execFileSync("node", [path.join(tools, "gen-site-visual-manifest.mjs"), out, vout, site], { stdio: "pipe" });
  execFileSync("node", [path.join(tools, "apply-site-visual.mjs"), site, vout], { stdio: "pipe", cwd: ROOT });
  console.log("visual OK", site);
}
console.log("visual done for", sites.length, "sites");
