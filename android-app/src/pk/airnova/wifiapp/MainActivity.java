package pk.airnova.wifiapp;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

public class MainActivity extends Activity {
    private static final String PREFS = "airnova_wifi_app";
    private static final String KEY_SERVER = "server_url";

    private WebView webView;
    private ProgressBar progressBar;
    private LinearLayout setupView;
    private EditText serverInput;
    private TextView errorLabel;
    private SharedPreferences prefs;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences(PREFS, MODE_PRIVATE);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#F4F7F6"));

        // 1. WebView
        webView = new WebView(this);
        webView.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));
        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setLoadWithOverviewMode(true);
        ws.setUseWideViewPort(true);
        ws.setBuiltInZoomControls(false);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(webView, true);

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                if (progressBar != null) {
                    progressBar.setProgress(newProgress);
                    progressBar.setVisibility(newProgress < 100 ? View.VISIBLE : View.GONE);
                }
            }
        });

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase() : "";
                String host = uri.getHost() != null ? uri.getHost().toLowerCase() : "";
                // Open WhatsApp / phone links in native apps
                if (host.contains("wa.me") || host.contains("whatsapp.com") || scheme.equals("whatsapp") || scheme.equals("tel")) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                        return true;
                    } catch (Exception ignored) {}
                }
                return false;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    showSetup("سرور سے رابطہ نہیں ہو سکا — اپنا Ubuntu IP یا ڈومین چیک کریں\nCannot reach server — check IP/URL");
                }
            }
        });
        root.addView(webView);

        // 2. Top loading bar
        progressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        FrameLayout.LayoutParams pbLp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(3));
        pbLp.gravity = Gravity.TOP;
        progressBar.setLayoutParams(pbLp);
        progressBar.setMax(100);
        progressBar.setVisibility(View.GONE);
        root.addView(progressBar);

        // 3. Subtle floating gear button (bottom-left) to change server IP anytime
        Button gearBtn = new Button(this);
        gearBtn.setText("⚙");
        gearBtn.setTextColor(Color.WHITE);
        gearBtn.setTextSize(14);
        gearBtn.setPadding(0, 0, 0, 0);
        GradientDrawable gearBg = new GradientDrawable();
        gearBg.setColor(Color.parseColor("#CC0F766E"));
        gearBg.setCornerRadius(dp(20));
        gearBtn.setBackground(gearBg);
        FrameLayout.LayoutParams gLp = new FrameLayout.LayoutParams(dp(38), dp(38));
        gLp.gravity = Gravity.BOTTOM | Gravity.START;
        gLp.setMargins(dp(12), 0, 0, dp(64));
        gearBtn.setLayoutParams(gLp);
        gearBtn.setOnClickListener(v -> openChangeServerDialog());
        root.addView(gearBtn);

        // 4. First-time Server Setup View
        setupView = buildSetupView();
        root.addView(setupView);

        setContentView(root);

        String saved = prefs.getString(KEY_SERVER, "").trim();
        if (saved.isEmpty()) {
            showSetup(null);
        } else {
            openAppUrl(saved);
        }
    }

    private LinearLayout buildSetupView() {
        LinearLayout wrap = new LinearLayout(this);
        wrap.setOrientation(LinearLayout.VERTICAL);
        wrap.setGravity(Gravity.CENTER);
        wrap.setBackgroundColor(Color.parseColor("#F4F7F6"));
        wrap.setPadding(dp(24), dp(32), dp(24), dp(32));
        wrap.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(22), dp(26), dp(22), dp(26));
        GradientDrawable cardBg = new GradientDrawable();
        cardBg.setColor(Color.WHITE);
        cardBg.setCornerRadius(dp(20));
        cardBg.setStroke(dp(1), Color.parseColor("#E2E8F0"));
        card.setBackground(cardBg);

        TextView title = new TextView(this);
        title.setText("AirNova Fiber WiFi App");
        title.setTextSize(22);
        title.setTextColor(Color.parseColor("#0F766E"));
        title.setGravity(Gravity.CENTER);
        title.setPadding(0, 0, 0, dp(6));
        card.addView(title);

        TextView sub = new TextView(this);
        sub.setText("اپنے Ubuntu سرور کا IP یا ڈومین لکھیں\nEnter your ISP Server IP or Domain");
        sub.setTextSize(13.5f);
        sub.setTextColor(Color.parseColor("#475569"));
        sub.setGravity(Gravity.CENTER);
        sub.setPadding(0, 0, 0, dp(16));
        card.addView(sub);

        errorLabel = new TextView(this);
        errorLabel.setTextSize(12.5f);
        errorLabel.setTextColor(Color.parseColor("#B91C1C"));
        errorLabel.setGravity(Gravity.CENTER);
        errorLabel.setPadding(0, 0, 0, dp(12));
        errorLabel.setVisibility(View.GONE);
        card.addView(errorLabel);

        serverInput = new EditText(this);
        serverInput.setHint("e.g. 192.168.1.50 or isp.yourdomain.com");
        serverInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        serverInput.setSingleLine(true);
        serverInput.setPadding(dp(14), dp(12), dp(14), dp(12));
        GradientDrawable inpBg = new GradientDrawable();
        inpBg.setColor(Color.parseColor("#F8FAFC"));
        inpBg.setCornerRadius(dp(12));
        inpBg.setStroke(dp(1), Color.parseColor("#CBD5E1"));
        serverInput.setBackground(inpBg);
        card.addView(serverInput);

        Button goBtn = new Button(this);
        goBtn.setText("Connect & Open App →");
        goBtn.setTextColor(Color.WHITE);
        goBtn.setTextSize(15);
        GradientDrawable btnBg = new GradientDrawable();
        btnBg.setColor(Color.parseColor("#0D9488"));
        btnBg.setCornerRadius(dp(14));
        goBtn.setBackground(btnBg);
        LinearLayout.LayoutParams bLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(48));
        bLp.topMargin = dp(16);
        goBtn.setLayoutParams(bLp);
        goBtn.setOnClickListener(v -> {
            String raw = serverInput.getText().toString().trim();
            if (raw.isEmpty()) {
                Toast.makeText(this, "Server IP ya domain enter karein", Toast.LENGTH_SHORT).show();
                return;
            }
            String url = normalizeUrl(raw);
            prefs.edit().putString(KEY_SERVER, url).apply();
            openAppUrl(url);
        });
        card.addView(goBtn);

        wrap.addView(card);
        return wrap;
    }

    private String normalizeUrl(String raw) {
        String s = raw.trim();
        if (!s.startsWith("http://") && !s.startsWith("https://")) {
            s = "http://" + s;
        }
        while (s.endsWith("/")) s = s.substring(0, s.length() - 1);
        if (!s.endsWith("/customer-app") && !s.endsWith("/customer-app/index.php")) {
            s = s + "/customer-app/";
        } else if (s.endsWith("/customer-app")) {
            s = s + "/";
        }
        return s;
    }

    private void openAppUrl(String url) {
        setupView.setVisibility(View.GONE);
        webView.setVisibility(View.VISIBLE);
        webView.loadUrl(url);
    }

    private void showSetup(String err) {
        webView.setVisibility(View.GONE);
        setupView.setVisibility(View.VISIBLE);
        String saved = prefs.getString(KEY_SERVER, "");
        if (!saved.isEmpty() && serverInput.getText().toString().isEmpty()) {
            serverInput.setText(saved.replace("/customer-app/", "").replace("http://", ""));
        }
        if (err != null && !err.isEmpty()) {
            errorLabel.setText(err);
            errorLabel.setVisibility(View.VISIBLE);
        } else {
            errorLabel.setVisibility(View.GONE);
        }
    }

    private void openChangeServerDialog() {
        EditText input = new EditText(this);
        input.setSingleLine(true);
        input.setHint("e.g. 192.168.1.50");
        input.setText(prefs.getString(KEY_SERVER, "").replace("/customer-app/", "").replace("http://", ""));
        new AlertDialog.Builder(this)
                .setTitle("ISP Server IP / URL")
                .setMessage("Apne Ubuntu server ka IP ya domain darj karein:")
                .setView(input)
                .setPositiveButton("Connect", (d, w) -> {
                    String raw = input.getText().toString().trim();
                    if (!raw.isEmpty()) {
                        String url = normalizeUrl(raw);
                        prefs.edit().putString(KEY_SERVER, url).apply();
                        openAppUrl(url);
                    }
                })
                .setNegativeButton("Cancel", null)
                .show();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.getVisibility() == View.VISIBLE && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}
