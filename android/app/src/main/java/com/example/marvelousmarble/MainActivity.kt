package com.example.marvelousmarble

import android.annotation.SuppressLint
import android.app.WallpaperManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.util.Log
import android.view.View
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.webkit.WebViewAssetLoader

class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        // Install official Material 3 splash screen before super.onCreate
        installSplashScreen()

        super.onCreate(savedInstanceState)

        // Keep screen on while interacting & fullscreen immersion
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        val rootLayout = FrameLayout(this)
        setContentView(rootLayout)

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            setLayerType(View.LAYER_TYPE_HARDWARE, null)

            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                allowFileAccess = true
                allowContentAccess = true
                allowFileAccessFromFileURLs = true
                allowUniversalAccessFromFileURLs = true
                mediaPlaybackRequiresUserGesture = false
                mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
                cacheMode = WebSettings.LOAD_DEFAULT
            }

            addJavascriptInterface(AppJsInterface(), "AndroidApp")

            webChromeClient = object : WebChromeClient() {
                override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
                    Log.d("MarvelousMarbleJS", "${consoleMessage?.message()} -- line ${consoleMessage?.lineNumber()} of ${consoleMessage?.sourceId()}")
                    return true
                }

                override fun onGeolocationPermissionsShowPrompt(
                    origin: String?,
                    callback: GeolocationPermissions.Callback?
                ) {
                    callback?.invoke(origin, true, false)
                }
            }

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView?,
                    request: WebResourceRequest?
                ): WebResourceResponse? {
                    return request?.url?.let { assetLoader.shouldInterceptRequest(it) }
                }

                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    Log.d("MarvelousMarble", "Page loaded: $url")
                }
            }

            loadUrl("https://appassets.androidplatform.net/assets/www/index.html")
        }

        rootLayout.addView(
            webView,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        )
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
    }

    override fun onPause() {
        super.onPause()
        webView.onPause()
    }

    override fun onDestroy() {
        super.onDestroy()
        webView.destroy()
    }

    inner class AppJsInterface {
        @JavascriptInterface
        fun saveWallpaperSettings(jsonString: String) {
            try {
                val prefs = getSharedPreferences("wallpaper_settings", Context.MODE_PRIVATE)
                prefs.edit().putString("settings_json", jsonString).apply()
                MarvelousMarbleWallpaperService.notifySettingsChanged(jsonString)
            } catch (e: Exception) {
                Log.e("MarvelousMarble", "Error saving wallpaper settings: ${e.message}", e)
            }
        }

        @JavascriptInterface
        fun getWallpaperSettings(): String {
            val prefs = getSharedPreferences("wallpaper_settings", Context.MODE_PRIVATE)
            return prefs.getString("settings_json", "{}") ?: "{}"
        }

        @JavascriptInterface
        fun saveWallpaperZoom(zoom: Float) {
            val prefs = getSharedPreferences("wallpaper_settings", Context.MODE_PRIVATE)
            prefs.edit().putFloat("wallpaper_zoom", zoom).apply()
        }

        @JavascriptInterface
        fun getWallpaperZoom(): Float {
            val prefs = getSharedPreferences("wallpaper_settings", Context.MODE_PRIVATE)
            return prefs.getFloat("wallpaper_zoom", 1.0f)
        }

        @JavascriptInterface
        fun applyLiveWallpaper() {
            try {
                val intent = Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER).apply {
                    putExtra(
                        WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                        ComponentName(this@MainActivity, MarvelousMarbleWallpaperService::class.java)
                    )
                }
                startActivity(intent)
            } catch (e: Exception) {
                Log.e("MarvelousMarble", "Could not start live wallpaper chooser: ${e.message}")
            }
        }
    }
}
