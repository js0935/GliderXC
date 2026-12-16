import fs from "node:fs";
const s=fs.readFileSync("D:/GliderXC/site/assets/abertura-4gjVubLe.js","utf8");
const i=s.indexOf("var wl=");
console.log("wl @",i);
const seg=s.slice(i,i+300);
console.log(seg);
// 找出所有 id:`...` 在 wl 區塊裡
const end=s.indexOf(";var ",i+10);
const block=s.slice(i, end>0?end:i+20000);
const ids=[...block.matchAll(/id:`([a-z0-9\-]+)`/g)].map(m=>m[1]);
console.log("區塊長度",block.length,"id 數量",ids.length);
console.log([...new Set(ids)].slice(0,40).join(", "));
