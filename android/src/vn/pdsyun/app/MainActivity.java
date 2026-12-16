package vn.pdsyun.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {
    private static final String HOST = "pd-syun.vercel.app";
    private static final String HOME = "https://" + HOST + "/";
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(5, 6, 15));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setUserAgentString(s.getUserAgentString() + " PDSyunApp/1.0");
        web.setWebViewClient(new WebViewClient() {
            // Trang của web mở trong app, liên kết ngoài mở bằng app tương ứng
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String link) {
                Uri url = Uri.parse(link);
                if ("https".equals(url.getScheme()) && HOST.equals(url.getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, url));
                } catch (Exception ignored) {
                    // Không có app nào mở được liên kết này
                }
                return true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (!request.isForMainFrame()) return;
                String page = "<meta name='viewport' content='width=device-width'>"
                        + "<body style='background:#05060f;color:#fff;font-family:sans-serif;text-align:center;padding-top:40vh'>"
                        + "<p>Không có kết nối mạng</p><a style='color:#c3e9ff' href='" + HOME + "'>Thử lại</a>";
                view.loadDataWithBaseURL(null, page, "text/html", "utf-8", null);
            }
        });
        setContentView(web);
        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        web.saveState(state);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
