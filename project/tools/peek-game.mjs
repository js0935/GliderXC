import fs from "node:fs";
const DATA="D:/GliderXC/site/_data";
const js=fs.readFileSync("D:/GliderXC/site/assets/jogo-comum-cjBvasPn.js","utf8");
const dt={};
for(const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(",")){
  const m=pair.match(/^\s*[`"]([^`"]+)[`"]\s*:\s*[`"]([0-9a-f]{64})[`"]\s*$/);
  if(m)dt[m[1]]=m[2];
}
const H20=h=>h.slice(0,20);
const k="research/dulan";
const files=JSON.parse(fs.readFileSync(`${DATA}/${H20(dt[k])}/catalog/${k}.json`,"utf8")).files;
console.log("keys:",Object.keys(files).join(","));
const p=`${DATA}/${files["game.json"]}/${k}/game.json`;
const raw=fs.readFileSync(p,"utf8");
console.log("長度",raw.length);
console.log(raw.slice(0,600));
