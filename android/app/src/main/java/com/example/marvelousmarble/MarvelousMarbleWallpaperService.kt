package com.example.marvelousmarble

import android.annotation.SuppressLint
import android.app.Presentation
import android.content.Context
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.service.wallpaper.WallpaperService
import android.util.Log
import android.view.Display
import android.view.SurfaceHolder
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject
import java.util.Collections

class MarvelousMarbleWallpaperService : WallpaperService() {

    companion object {
        private val activePresentations = Collections.synchronizedSet(mutableSetOf<WallpaperPresentation>())

        fun notifySettingsChanged(settingsJson: String) {
            val mainHandler = Handler(Looper.getMainLooper())
            mainHandler.post {
                synchronized(activePresentations) {
                    for (presentation in activePresentations) {
                        presentation.applySettings(settingsJson)
                    }
                }
            }
        }
    }

    override fun onCreateEngine(): Engine {
        return MarvelousMarbleEngine()
    }

    inner class MarvelousMarbleEngine : Engine() {
        private val mainHandler = Handler(Looper.getMainLooper())
        private var virtualDisplay: VirtualDisplay? = null
        private var presentation: WallpaperPresentation? = null
        private var isVisibleState = false

        override fun onCreate(surfaceHolder: SurfaceHolder) {
            super.onCreate(surfaceHolder)
        }

        override fun onSurfaceCreated(holder: SurfaceHolder) {
            super.onSurfaceCreated(holder)
            val rect = holder.surfaceFrame
            val width = if (rect.width() > 0) rect.width() else resources.displayMetrics.widthPixels
            val height = if (rect.height() > 0) rect.height() else resources.displayMetrics.heightPixels
            mainHandler.post {
                setupVirtualDisplayAndPresentation(holder, width, height)
            }
        }

        override fun onSurfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
            super.onSurfaceChanged(holder, format, width, height)
            if (width <= 0 || height <= 0 || !holder.surface.isValid) return

            mainHandler.post {
                setupVirtualDisplayAndPresentation(holder, width, height)
            }
        }

        private fun setupVirtualDisplayAndPresentation(holder: SurfaceHolder, width: Int, height: Int) {
            try {
                presentation?.dismiss()
                virtualDisplay?.release()

                val displayManager = getSystemService(Context.DISPLAY_SERVICE) as DisplayManager
                val densityDpi = resources.displayMetrics.densityDpi

                virtualDisplay = displayManager.createVirtualDisplay(
                    "MarvelousMarbleVirtualDisplay",
                    width,
                    height,
                    densityDpi,
                    holder.surface,
                    DisplayManager.VIRTUAL_DISPLAY_FLAG_PRESENTATION
                )

                val display = virtualDisplay?.display
                if (display != null) {
                    presentation = WallpaperPresentation(this@MarvelousMarbleWallpaperService, display)
                    presentation?.show()

                    if (isVisibleState) {
                        presentation?.onResume()
                    }
                }
            } catch (e: Exception) {
                Log.e("MarvelousMarbleWallpaper", "Error creating virtual display: ${e.message}", e)
            }
        }

        override fun onVisibilityChanged(visible: Boolean) {
            super.onVisibilityChanged(visible)
            isVisibleState = visible

            mainHandler.post {
                if (visible) {
                    presentation?.onResume()
                } else {
                    presentation?.onPause()
                }
            }
        }

        override fun onOffsetsChanged(
            xOffset: Float,
            yOffset: Float,
            xOffsetStep: Float,
            yOffsetStep: Float,
            xPixelOffset: Int,
            yPixelOffset: Int
        ) {
            super.onOffsetsChanged(xOffset, yOffset, xOffsetStep, yOffsetStep, xPixelOffset, yPixelOffset)
            if (isVisibleState) {
                mainHandler.post {
                    presentation?.onOffsetsChanged(xOffset, yOffset)
                }
            }
        }

        override fun onSurfaceDestroyed(holder: SurfaceHolder) {
            super.onSurfaceDestroyed(holder)
            mainHandler.post {
                presentation?.dismiss()
                presentation = null
                virtualDisplay?.release()
                virtualDisplay = null
            }
        }

        override fun onDestroy() {
            super.onDestroy()
            mainHandler.post {
                presentation?.dismiss()
                presentation = null
                virtualDisplay?.release()
                virtualDisplay = null
            }
        }
    }

    class WallpaperPresentation(
        context: Context,
        display: Display
    ) : Presentation(context, display) {
        var webView: WebView? = null

        @SuppressLint("SetJavaScriptEnabled")
        override fun onCreate(savedInstanceState: Bundle?) {
            super.onCreate(savedInstanceState)
            activePresentations.add(this)

            window?.apply {
                setBackgroundDrawable(ColorDrawable(Color.BLACK))
                addFlags(
                    WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED or
                    WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
                )
            }

            val assetLoader = WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(context))
                .build()

            val rootLayout = FrameLayout(context).apply {
                layoutParams = ViewGroup.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT
                )
                setBackgroundColor(Color.BLACK)
            }

            webView = WebView(context).apply {
                layoutParams = FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT
                )
                setLayerType(View.LAYER_TYPE_HARDWARE, null)

                settings.apply {
                    javaScriptEnabled = true
                    domStorageEnabled = true
                    allowFileAccess = true
                    allowContentAccess = true
                    mediaPlaybackRequiresUserGesture = false
                    mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
                    cacheMode = WebSettings.LOAD_DEFAULT
                }

                addJavascriptInterface(WallpaperJsInterface(context), "AndroidWallpaper")

                webChromeClient = object : WebChromeClient() {
                    override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
                        Log.d("WallpaperJS", "${consoleMessage?.message()} -- line ${consoleMessage?.lineNumber()}")
                        return true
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
                        val prefs = context.getSharedPreferences("wallpaper_settings", Context.MODE_PRIVATE)
                        val settingsJson = prefs.getString("settings_json", "{}") ?: "{}"
                        val escapedJson = try {
                            JSONObject(settingsJson).toString()
                        } catch (e: Exception) {
                            "{}"
                        }
                        val zoom = prefs.getFloat("wallpaper_zoom", 1.0f)
                        view?.evaluateJavascript(
                            "document.body.classList.add('wallpaper-mode'); if(window.earthEngine) { window.earthEngine.applySettings($escapedJson); window.earthEngine.setZoom($zoom); }",
                            null
                        )
                    }
                }

                loadUrl("https://appassets.androidplatform.net/assets/www/index.html?mode=wallpaper")
            }

            rootLayout.addView(webView)
            setContentView(rootLayout)
        }

        fun applySettings(settingsJson: String) {
            try {
                val escapedJson = JSONObject(if (settingsJson.isBlank()) "{}" else settingsJson).toString()
                val js = "if(window.earthEngine) { window.earthEngine.applySettings($escapedJson); } window.dispatchEvent(new CustomEvent('wallpaperSettings', { detail: $escapedJson }));"
                webView?.evaluateJavascript(js, null)
            } catch (e: Exception) {
                Log.e("WallpaperPresentation", "Error applying settings: ${e.message}", e)
            }
        }

        fun onResume() {
            webView?.onResume()
            val prefs = context.getSharedPreferences("wallpaper_settings", Context.MODE_PRIVATE)
            val settingsJson = prefs.getString("settings_json", "{}") ?: "{}"
            val escapedJson = try {
                JSONObject(settingsJson).toString()
            } catch (e: Exception) {
                "{}"
            }
            val zoom = prefs.getFloat("wallpaper_zoom", 1.0f)
            webView?.evaluateJavascript(
                "if(window.earthEngine) { window.earthEngine.isSpinning = true; window.earthEngine.applySettings($escapedJson); window.earthEngine.setZoom($zoom); window.earthEngine.focusOnUserLocation(true); }",
                null
            )
        }

        fun onPause() {
            webView?.onPause()
            webView?.evaluateJavascript(
                "if(window.earthEngine) { window.earthEngine.isSpinning = false; }",
                null
            )
        }

        fun onOffsetsChanged(xOffset: Float, yOffset: Float) {
            val script = "window.dispatchEvent(new CustomEvent('wallpaperOffset', { detail: { xOffset: $xOffset, yOffset: $yOffset } }));"
            webView?.evaluateJavascript(script, null)
        }

        override fun onDetachedFromWindow() {
            activePresentations.remove(this)
            super.onDetachedFromWindow()
            webView?.destroy()
            webView = null
        }
    }

    class WallpaperJsInterface(private val context: Context) {
        @JavascriptInterface
        fun isLiveWallpaper(): Boolean = true

        @JavascriptInterface
        fun getWallpaperSettings(): String {
            val prefs = context.getSharedPreferences("wallpaper_settings", Context.MODE_PRIVATE)
            return prefs.getString("settings_json", "{}") ?: "{}"
        }

        @JavascriptInterface
        fun getWallpaperZoom(): Float {
            val prefs = context.getSharedPreferences("wallpaper_settings", Context.MODE_PRIVATE)
            return prefs.getFloat("wallpaper_zoom", 1.0f)
        }

        @JavascriptInterface
        fun getPackageName(): String = context.packageName
    }
}
