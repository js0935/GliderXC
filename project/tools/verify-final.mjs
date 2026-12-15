import fs from "node:fs";
import { execFileSync } from "node:child_process";
const APK="D:/GliderXC/build/dist/GliderXC-offline-debug.apk";
const size=(fs.statSync(APK).size/1e9).toFixed(2);
console.log("APK",size,"GB");
const out=execFileSync("powershell",["-NoProfile","-Command",
 `Add-Type -AssemblyName System.IO.Compression.FileSystem; $z=[System.IO.Compression.ZipFile]::OpenRead('${APK}'); $z.Entries|ForEach-Object{$_.FullName}; $z.Dispose()`],
 {maxBuffer:1<<28}).toString();
const e=out.split(/\r?\n/).filter(Boolean);
console.log("entries",e.length);
const sites=[...new Set(e.filter(x=>x.startsWith("assets/site/_sites/")).map(x=>x.split("/")[3]))];
console.log("站點",sites.length);
// 檢查 jogo-menu 內是否含站點 objectives
const jm=execFileSync("powershell",["-NoProfile","-Command",
 `Add-Type -AssemblyName System.IO.Compression.FileSystem; $z=[System.IO.Compression.ZipFile]::OpenRead('${APK}'); $en=$z.Entries|Where-Object{$_.FullName -eq 'assets/site/assets/jogo-menu-yoPJTj7U.js'}; $ms=New-Object System.IO.MemoryStream; $en.Open().CopyTo($ms); $t=[System.Text.Encoding]::UTF8.GetString($ms.ToArray()); $z.Dispose(); @{ dulan=$t.Contains('activities/dulan.json'); hehuanshan=$t.Contains('activities/hehuanshan.json'); ramps=$t.Contains('都蘭山起飛場'); cur=$t.Contains('__curSite') } | ConvertTo-Json -Compress`],
 {maxBuffer:1<<27}).toString().trim();
console.log("bundle 檢查",jm);
console.log("api/placar", e.includes("assets/site/api/placar"), " api/semana", e.includes("assets/site/api/semana"));
