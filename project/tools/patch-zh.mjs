// patch-zh.mjs — 在 abertura chunk 註冊 zh（繁體中文）語言
import fs from 'node:fs';
const f = 'site/assets/abertura-A0GX5AKb.js';
let s = fs.readFileSync(f, 'utf8');
let changed = false;

// 1) 語言 chunk 註冊表
const regOld = 'ja:()=>S(()=>import(`./ja-kS38eUKL.js`),[])}';
const regNew = 'ja:()=>S(()=>import(`./ja-kS38eUKL.js`),[]),zh:()=>S(()=>import(`./zh-Hant-DZj_nn5s.js`),[])}';
if (!s.includes('./zh-Hant-DZj_nn5s.js')) {
  if (!s.includes(regOld)) throw new Error('找不到註冊表锚點');
  s = s.replace(regOld, regNew); changed = true;
  console.log('註冊表：已加入 zh');
} else console.log('註冊表：已 patch 過');

// 2) 語言清單（選單 UI 用）
const flagTW = '<rect width="30" height="20" fill="#fe0000"/><rect width="15" height="10" fill="#000095"/><circle cx="7.5" cy="5" r="2.4" fill="#fff"/>';
const listOld = 'fill="#bc002d"/>`}];';
const listNew = 'fill="#bc002d"/>`},{id:`zh`,name:`繁體中文`,intl:`zh-TW`,og:`zh_TW`,path:`zh`,flag:`' + flagTW + '`}];';
if (!s.includes('name:`繁體中文`')) {
  if (!s.includes(listOld)) throw new Error('找不到語言清單锚點');
  s = s.replace(listOld, listNew); changed = true;
  console.log('語言清單：已加入繁體中文');
} else console.log('語言清單：已 patch 過');

if (changed) { fs.writeFileSync(f, s, 'utf8'); console.log('已寫回'); }
