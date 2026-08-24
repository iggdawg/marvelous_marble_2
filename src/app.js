/**
 * Main Application Bootstrap
 * Supports Android Live Wallpaper mode & home screen parallax swipe
 */

import { EarthEngine } from './engine/EarthEngine.js';
import { PixelFrame } from './ui/PixelFrame.js';
import { ControlPanel } from './ui/ControlPanel.js';

function startApp() {
  const canvasContainer = document.getElementById('canvasContainer');
  const uiContainer = document.getElementById('uiContainer');
  const splashScreen = document.getElementById('splashScreen');

  const dismissSplash = () => {
    if (splashScreen) {
      splashScreen.classList.add('fade-out');
      setTimeout(() => {
        if (splashScreen && splashScreen.parentNode) {
          splashScreen.remove();
        }
      }, 500);
    }
  };

  // Immediate dismiss timeout fallback (ensures loading screen never hangs)
  setTimeout(dismissSplash, 600);

  try {
    if (!canvasContainer || !uiContainer) {
      console.error('Missing root containers #canvasContainer or #uiContainer');
      dismissSplash();
      return;
    }

    // Initialize 3D Earth Engine
    const engine = new EarthEngine(canvasContainer);

    // Initialize Pixel Phone Frame Overlay
    const pixelFrame = new PixelFrame(canvasContainer);

    // Initialize Control Panel
    const controlPanel = new ControlPanel(uiContainer, engine, pixelFrame);

    // Bind location change updates to ControlPanel UI
    engine.onLocationChange = (loc) => {
      if (controlPanel && typeof controlPanel.updateStatusBadge === 'function') {
        controlPanel.updateStatusBadge(loc.city, loc.lat, loc.lon);
      }
    };

    // Expose global instance
    window.earthEngine = engine;
    window.marvelousMarble = {
      engine,
      pixelFrame,
      controlPanel
    };

    // Check if running in Live Wallpaper Mode
    const isWallpaperMode = window.location.search.includes('mode=wallpaper') || 
                            (window.AndroidWallpaper && typeof window.AndroidWallpaper.isLiveWallpaper === 'function' && window.AndroidWallpaper.isLiveWallpaper());
    
    if (isWallpaperMode) {
      document.body.classList.add('wallpaper-mode');
      const mainCard = document.getElementById('mainControlCard');
      const topBar = document.querySelector('.top-bar-overlay');
      const floatBtn = document.getElementById('btnFloatingShowUi');
      if (mainCard) mainCard.style.display = 'none';
      if (topBar) topBar.style.display = 'none';
      if (floatBtn) floatBtn.style.display = 'none';
      if (splashScreen) splashScreen.remove();
    }

    // Handle Home Screen Swipe Parallax (onOffsetsChanged from Android WallpaperService)
    window.addEventListener('wallpaperOffset', (e) => {
      if (e.detail && typeof e.detail.xOffset === 'number') {
        engine.handleWallpaperScrollOffset(e.detail.xOffset);
      }
    });

    // Handle live settings updates pushed from Android WallpaperService / App interface
    window.addEventListener('wallpaperSettings', (e) => {
      if (e.detail && engine) {
        engine.applySettings(e.detail, false);
        if (controlPanel && typeof controlPanel.syncFromEngine === 'function') {
          controlPanel.syncFromEngine();
        }
      }
    });

    // Dismiss splash screen smoothly after engine startup
    setTimeout(dismissSplash, 250);

    console.log('Marvelous Marble engine initialized successfully');
  } catch (err) {
    console.error('Error starting Marvelous Marble:', err);
    dismissSplash();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startApp);
} else {
  startApp();
}
