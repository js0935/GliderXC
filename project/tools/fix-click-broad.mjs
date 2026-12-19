import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-KMJ-CtTi.js";
let t=fs.readFileSync(J,"utf8");
const OLD="document.addEventListener(`click`,e=>{try{const b=e.target&&e.target.closest?e.target.closest(`button`):null;if(!b)return;const tx=(b.textContent||``).trim();for(const r of __SITE_NAMES){if(tx.indexOf(r[0])>=0){window.__csVal=r[2];window.__csSrc=`click`;window.__csClickAt=performance.now();return}}}catch(__e){}},!0)";
const NEW="document.addEventListener(`click`,e=>{try{let el=e.target;for(let k=0;k<4&&el;k++,el=el.parentElement){const tx=(el.textContent||``).trim();if(!tx||tx.length>40)continue;for(const r of __SITE_NAMES){if(tx===r[0]||tx.startsWith(r[0])){const now=performance.now();window.__csVal=r[2];window.__csSrc=`click`;window.__csClickAt=now;if(!window.__rcAt||now-window.__rcAt>600){window.__rcAt=now;const node=el;setTimeout(()=>{try{node.click()}catch(__e2){}},280)}return}}}}catch(__e){}},!0)";
if(t.includes(OLD)){t=t.replace(OLD,NEW);fs.writeFileSync(J,t,"utf8");console.log("click 比對放寬 + 一次重繪");}else console.log("樣式不符");
