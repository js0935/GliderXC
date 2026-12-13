package local.gliderxc.offline;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.webkit.ConsoleMessage;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * 離線殼：用 shouldInterceptRequest 把 https://appassets.androidplatform.net/*
 * 映射到 APK assets 內的 site\ 鏡像。
 *
 * 站點切換：assets/site/_sites/<site>/ 內有 16 個台灣飛行場的地形
 * （height.bin / landcover.bin / world/fisico/relevo/*）。
 * 啟動時選站點，serve() 會把 regions/queimado/<logical> 改寫成 _sites/<site>/<logical>，
 * 並對 hires/* 回 404（引擎自動退回 30 m 的 height.bin）。
 */
public class MainActivity extends Activity {

    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String ASSET_PREFIX = "site";
    private static final String PREFS = "gliderxc";
    private static final String KEY_SITE = "site";
    private static final String DEFAULT_SITE = "sintetico";

    /** 站點 id → 顯示名稱（順序即選單順序） */
    private static final String[][] SITES = {
            {"sintetico",   "賽嘉飛行場（屏東）"},
            {"hehuanshan",  "合歡山武嶺"},
            {"lalashan",    "拉拉山"},
            {"dulan",       "都蘭山"},
            {"wuzhishan",   "五指山"},
            {"liushishan",  "六十石山"},
            {"chikeshan",   "赤科山"},
            {"longpan",     "龍磐公園"},
            {"dagangshan",  "大崗山"},
            {"baguashan",   "八卦山"},
            {"mingde",      "明德水庫"},
            {"taimali",     "太麻里金針山"},
            {"luye",        "鹿野高台"},
            {"puli",        "埔里虎頭山"},
            {"waiao",       "外澳飛行傘基地"},
            {"wanli",       "萬里翡翠灣"}
    };

    private WebView web;
    private SharedPreferences prefs;
    private String site = DEFAULT_SITE;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
        site = prefs.getString(KEY_SITE, null);

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                return serve(req);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                // 保險：若引擎仍跳「不計排名飛行」，自動按下去
                view.evaluateJavascript(AUTO_FLY_JS, null);
            }
        });

        // 把 WebView 的 console 訊息轉到 logcat，方便在手機上診斷啟動失敗
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                android.util.Log.i("GXCONSOLE", m.messageLevel() + " " + m.message()
                        + " @" + m.sourceId() + ":" + m.lineNumber());
                return true;
            }
        });

        setContentView(web);
        hideSystemUi();

        if (site == null) site = DEFAULT_SITE;
        // 站點改在遊戲內的「地圖」頁選；啟動直接載入，不再跳選擇飛場對話框
        load();
    }

    private void load() {
        web.clearCache(true);
        web.loadUrl(ORIGIN + "/mini.html");
    }

    /** 站點選單；first = 第一次啟動（取消就沿用預設） */
    private void askSite(final boolean first) {
        String[] labels = new String[SITES.length];
        int checked = 0;
        for (int i = 0; i < SITES.length; i++) {
            labels[i] = SITES[i][1];
            if (SITES[i][0].equals(site)) checked = i;
        }
        new AlertDialog.Builder(this)
                .setTitle(first ? "選擇飛行場" : "選擇飛行場（重新載入地形）")
                .setSingleChoiceItems(labels, checked, new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface d, int which) {
                        d.dismiss();
                        String picked = SITES[which][0];
                        prefs.edit().putString(KEY_SITE, picked).apply();
                        if (picked.equals(site) && !first) {
                            load();
                            return;
                        }
                        site = picked;
                        Toast.makeText(MainActivity.this,
                                "地形：" + SITES[which][1], Toast.LENGTH_SHORT).show();
                        load();
                    }
                })
                .setNegativeButton(first ? "用賽嘉" : "取消", new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface d, int i) {
                        d.dismiss();
                        if (first) load();
                    }
                })
                .setCancelable(false)
                .show();
    }

    /** 監看 DOM，出現「不計排名飛行」就自動點下去（多語系） */
    private static final String AUTO_FLY_JS =
        "(function(){if(window.__autoFly)return;window.__autoFly=true;" +
        "var L=['不計排名飛行','Voar sem placar','Fly unranked','Volar sin clasificación','Sin clasificación']; " +
        "function c(){var b=document.querySelectorAll('button');" +
        "for(var i=0;i<b.length;i++){var t=(b[i].textContent||'').trim();" +
        "if(L.indexOf(t)>=0){b[i].click();return true;}}return false;}" +
        "try{new MutationObserver(c).observe(document.body,{childList:true,subtree:true});}catch(e){}" +
        "setInterval(c,800);})();";

    /** 沉浸式全螢幕：隱藏狀態列與導覽列，遊戲滿版 */
    private void hideSystemUi() {
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    private static final String ORIGIN_SITE = "https://gliderxc.com";

    private WebResourceResponse serve(WebResourceRequest req) {
        String path = req.getUrl().getPath();
        if (path == null || path.length() == 0) path = "/";
        if (path.equals("/")) path = "/mini.html";

        // POST 等寫入請求：離線無後端，回 JSON 讓遊戲自行降級
        if (!"GET".equalsIgnoreCase(req.getMethod())) {
            return resp(404, "application/json", "{\"erro\":\"offline\"}");
        }

        // 1) 內建資產優先（完全離線可玩）
        try {
            InputStream in = getAssets().open(ASSET_PREFIX + path);
            return new WebResourceResponse(mime(path), null, in);
        } catch (IOException ignored) { }

        // 2) 沒打包到的（其他日子、線上 API、圖示）：有網路就從官網代理
        return proxy(req);
    }

    /** 從 gliderxc.com 代理抓取（只在內建資產找不到時使用） */
    private WebResourceResponse proxy(WebResourceRequest req) {
        java.net.HttpURLConnection c = null;
        try {
            String q = req.getUrl().getQuery();
            String url = ORIGIN_SITE + req.getUrl().getPath() + (q != null ? "?" + q : "");
            android.util.Log.i("GXPROXY", "fetch " + url);
            c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
            c.setConnectTimeout(8000);
            c.setReadTimeout(15000);
            c.setRequestProperty("User-Agent", "Mozilla/5.0 (Android) GliderXCOffline/1.1");
            int code = c.getResponseCode();
            String ct = c.getContentType();
            InputStream in = (code >= 200 && code < 300) ? c.getInputStream() : c.getErrorStream();
            Map<String, String> h = new HashMap<>();
            h.put("Access-Control-Allow-Origin", "*");
            return new WebResourceResponse(ct != null ? ct : mime(req.getUrl().getPath()),
                    null, code, "proxy", h, in);
        } catch (Exception e) {
            if (c != null) c.disconnect();
            if (req.getUrl().getPath().startsWith("/api/")) {
                return resp(404, "application/json", "{\"erro\":\"offline\"}");
            }
            return resp(404, "text/plain", "not found: " + req.getUrl().getPath());
        }
    }

    private WebResourceResponse resp(int code, String mime, String body) {
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "*");
        return new WebResourceResponse(mime, "utf-8", code, "offline",
                headers, new ByteArrayInputStream(body.getBytes()));
    }

    private static String mime(String p) {
        p = p.toLowerCase();
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js"))   return "application/javascript";
        if (p.endsWith(".css"))  return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".png"))  return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".svg"))  return "image/svg+xml";
        if (p.endsWith(".ico"))  return "image/x-icon";
        if (p.endsWith(".glb"))  return "model/gltf-binary";
        if (p.endsWith(".m4a"))  return "audio/mp4";
        if (p.endsWith(".wav"))  return "audio/wav";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".woff")) return "font/woff";
        if (p.endsWith(".ttf"))  return "font/ttf";
        if (p.endsWith(".gz"))   return "application/gzip";
        return "application/octet-stream";
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
