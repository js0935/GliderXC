/* site-picker.js — 站點切換器（離線版外掛）
 * 在 mini.html 載入；右上角加一顆「站點」按鈕，點開選單可切換 16 個台灣飛行場。
 * 切換方式：設定 localStorage 的 micro-glider.mini.rampa，然後以 ?pesquisa=<site>:<site>-rampa 重新載入。
 * 賽嘉（預設）用 /mini.html（不帶參數）。
 */
(function () {
  if (window.__gxSitePicker) return;
  window.__gxSitePicker = true;

  var SITES = [
    ["", "賽嘉飛行場（屏東）"],
    ["datunshan", "大屯山"],
    ["dulan", "都蘭山"],
    ["hehuanshan", "合歡山武嶺"],
    ["lalashan", "拉拉山"],
    ["wuzhishan", "五指山"],
    ["liushishan", "六十石山"],
    ["chikeshan", "赤科山"],
    ["longpan", "龍磐公園"],
    ["dagangshan", "大崗山"],
    ["baguashan", "八卦山"],
    ["mingde", "明德水庫"],
    ["taimali", "太麻里金針山"],
    ["luye", "鹿野高台"],
    ["puli", "埔里虎頭山"],
    ["waiao", "外澳飛行傘基地"],
    ["wanli", "萬里翡翠灣"],
  ];

  function currentSite() {
    try {
      var q = new URLSearchParams(location.search);
      var v = q.get("pesquisa") || "";
      if (!v) {
        for (var k of q.keys()) {
          if (k.indexOf("pesquisa-") === 0) { v = k.slice(9) + ":" + (q.get(k) || ""); break; }
        }
      }
      var s = String(v).split(":")[0] || "";
      if (!s) s = String(localStorage.getItem("micro-glider.mini.rampa") || "");
      s = s.replace(/-rampa$/i, "");
      if (s === "queimado" || s === "santa-catarina" || s === "sc") return "";
      return s;
    } catch (e) { return ""; }
  }

  function go(id) {
    try {
      if (id) localStorage.setItem("micro-glider.mini.rampa", id + "-rampa");
      else localStorage.setItem("micro-glider.mini.rampa", "queimado");
    } catch (e) {}
    var base = location.pathname.replace(/[^/]*$/, "") || "/";
    if (id) location.href = base + "mini.html?pesquisa=" + encodeURIComponent(id) + ":" + encodeURIComponent(id + "-rampa");
    else location.href = base + "mini.html";
  }

  var css =
    "#gx-sites-btn{position:fixed;top:74px;right:10px;z-index:2147483000;display:flex;align-items:center;justify-content:center;gap:6px;" +
    "min-height:44px;padding:10px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:rgba(18,22,28,.72);" +
    "color:#fff;font:600 14px/1.1 system-ui,-apple-system,'Noto Sans TC',sans-serif;cursor:pointer;backdrop-filter:blur(6px);" +
    "touch-action:manipulation;-webkit-tap-highlight-color:transparent;box-shadow:0 2px 10px rgba(0,0,0,.35)}" +
    "#gx-sites-btn:active{transform:scale(.97)}" +
    "body.gx-flying #gx-sites-btn,body.gx-busy #gx-sites-btn{display:none}" +
    "#gx-sites-sheet{position:fixed;inset:0;z-index:2147483001;display:none;align-items:center;justify-content:center;" +
    "background:rgba(0,0,0,.55);font:15px/1.3 system-ui,-apple-system,'Noto Sans TC',sans-serif}" +
    "#gx-sites-sheet.on{display:flex}" +
    "#gx-sites-box{width:min(520px,92vw);max-height:82vh;overflow:auto;background:#12161c;color:#fff;border-radius:16px;" +
    "padding:14px 14px 10px;box-shadow:0 12px 40px rgba(0,0,0,.5);border:1px solid rgba(255,255,255,.14)}" +
    "#gx-sites-box h3{margin:2px 4px 10px;font-size:16px;font-weight:700;letter-spacing:.02em}" +
    ".gx-site{display:block;width:100%;min-height:46px;text-align:left;padding:12px 14px;margin:5px 0;border-radius:10px;border:1px solid rgba(255,255,255,.12);" +
    "background:rgba(255,255,255,.06);color:#fff;font-size:15px;cursor:pointer;touch-action:manipulation}" +
    ".gx-site.cur{border-color:#6ad07a;background:rgba(106,208,122,.18)}" +
    ".gx-site:active{transform:scale(.99)}" +
    ".gx-site-close{display:block;width:100%;min-height:44px;margin-top:8px;padding:10px;border-radius:10px;border:none;background:rgba(255,255,255,.14);color:#fff;font-size:14px;cursor:pointer;touch-action:manipulation}";

  function boot() {
    if (document.getElementById("gx-sites-btn")) return;
    var st = document.createElement("style");
    st.textContent = css;
    document.head.appendChild(st);

    var btn = document.createElement("button");
    btn.id = "gx-sites-btn";
    btn.type = "button";
    btn.title = "切換飛行場";
    btn.setAttribute("aria-label", "切換飛行場");
    btn.textContent = "站點";
    document.body.appendChild(btn);

    var sheet = document.createElement("div");
    sheet.id = "gx-sites-sheet";
    var box = document.createElement("div");
    box.id = "gx-sites-box";
    var h = document.createElement("h3");
    h.textContent = "選擇飛行場";
    box.appendChild(h);
    var cur = currentSite();
    SITES.forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "gx-site" + (s[0] === cur ? " cur" : "");
      b.textContent = s[1];
      b.addEventListener("click", function () { sheet.classList.remove("on"); go(s[0]); });
      box.appendChild(b);
    });
    var close = document.createElement("button");
    close.type = "button";
    close.className = "gx-site-close";
    close.textContent = "取消";
    close.addEventListener("click", function () { sheet.classList.remove("on"); });
    box.appendChild(close);
    sheet.appendChild(box);
    sheet.addEventListener("click", function (e) { if (e.target === sheet) sheet.classList.remove("on"); });
    document.body.appendChild(sheet);

    btn.addEventListener("click", function () { sheet.classList.add("on"); });

    // 飛行中（#hud 顯示）或右側按鈕區（全螢幕角按鈕／關閉鈕／選項鈕…）有重疊時隱藏站點按鈕
    var hud = document.getElementById("hud");
    var CANDS = ".sc-corner, .dia-fechar, .opt-close, .fm-close, .lb-panel, .look-sheet, .gw-back, .hud-menu-toggle, .opt-open, .rp-entry, .dia-rampa, .opt-tile, .opt-nav";
    function overlapsTopRight() {
      var vw = window.innerWidth || 1280;
      var box = { l: vw - 100, t: 70, r: vw, b: 122 };
      var els = document.querySelectorAll(CANDS);
      for (var i = 0; i < els.length; i++) {
        var e = els[i];
        var r = e.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        var s = getComputedStyle(e);
        if (s.visibility === "hidden" || s.display === "none" || Number(s.opacity) === 0) continue;
        if (!(r.right < box.l || r.left > box.r || r.bottom < box.t || r.top > box.b)) return true;
      }
      return false;
    }
    function sync() {
      var flying = hud && !hud.hidden;
      var busy = flying || overlapsTopRight();
      document.body.classList.toggle("gx-flying", !!flying);
      document.body.classList.toggle("gx-busy", !!busy);
      if (busy) sheet.classList.remove("on");
    }
    if (hud) {
      try { new MutationObserver(sync).observe(hud, { attributes: true, attributeFilter: ["hidden", "style", "class"] }); } catch (e) {}
    }
    try {
      new MutationObserver(sync).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "style", "class"] });
    } catch (e) {}
    setInterval(sync, 800);
    sync();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
