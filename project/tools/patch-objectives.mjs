import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-BYlvFfzl.js";
let t=fs.readFileSync(J,"utf8");
let n=0;
const a="function Tx(){return wx(I.id)??lx(I,en.taskId,vo(en.taskId)?.name??`Prova`)}var V=Tx(),";
if(t.includes(a)){
  t=t.replace(a,"function Tx(s){return(s?wx(s):null)??wx(I.id)??lx(I,en.taskId,vo(en.taskId)?.name??`Prova`)}var V=Tx(),__siteOf=e=>{let s=String(e||``).replace(/-rampa$/i,``);return s&&s!==`rampa`?s:``},__setSite=e=>{let s=__siteOf(e);if(!s)return;try{let v=Tx(s);v&&(V=v)}catch(__e){}},");
  n++;
}else console.log("Tx 樣式不符");
const b="(e.remember(t.map,t.date),e.prepare(t.date))";
if(t.includes(b)){t=t.replace(b,"(e.remember(t.map,t.date),e.prepare(t.date),__setSite(t.launch))");n++;}else console.log("g 樣式不符");
fs.writeFileSync(J,t,"utf8");console.log("改 "+n+" 處");
