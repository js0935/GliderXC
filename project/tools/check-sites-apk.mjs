import fs from "node:fs";
import { execFileSync } from "node:child_process";
const APK="D:/GliderXC/build/dist/GliderXC-offline-debug.apk";
const out=execFileSync("powershell",["-NoProfile","-Command",
 `Add-Type -AssemblyName System.IO.Compression.FileSystem; $z=[System.IO.Compression.ZipFile]::OpenRead('${APK}'); $z.Entries|ForEach-Object{$_.FullName}; $z.Dispose()`],
 {maxBuffer:1<<28}).toString();
const entries=out.split(/\r?\n/).filter(Boolean);
console.log("entries:",entries.length);
const sites=[...new Set(entries.filter(e=>e.startsWith("assets/site/_sites/")).map(e=>e.split("/")[3]))];
console.log("站點數:",sites.length, sites.join(","));
for(const s of ["sintetico","luye","hehuanshan"]){
  const n=entries.filter(e=>e.startsWith(`assets/site/_sites/${s}/`)).length;
  console.log(`  ${s}: ${n} 檔`);
}
console.log("dex 含『選擇飛行場』:", execFileSync("powershell",["-NoProfile","-Command",
 `Add-Type -AssemblyName System.IO.Compression.FileSystem; $z=[System.IO.Compression.ZipFile]::OpenRead('${APK}'); $e=$z.Entries|Where-Object{$_.FullName -eq 'classes.dex'}; $ms=New-Object System.IO.MemoryStream; $e.Open().CopyTo($ms); $t=[System.Text.Encoding]::UTF8.GetString($ms.ToArray()); $z.Dispose(); if($t.Contains('選擇飛行場')){'YES'}else{'NO'}`],
 {maxBuffer:1<<26}).toString().trim());
