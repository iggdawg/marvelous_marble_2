/**
 * Control Panel UI Component
 * Provides Material You styled controls for spin speed, location & cloud sync,
 * satellite weather presets, solar time scrubber, and Pixel phone preview.
 */

import { POPULAR_LOCATIONS } from '../utils/geolocation.js';
import { CLOUD_PRESETS } from '../utils/cloudProcessor.js';

export class ControlPanel {
  constructor(container, engine, pixelFrame) {
    this.container = container;
    this.engine = engine;
    this.pixelFrame = pixelFrame;
    this.isOpen = true;
    this.domElement = null;

    this.init();
  }

  init() {
    this.domElement = document.createElement('div');
    this.domElement.className = 'control-panel-wrapper';
    this.domElement.innerHTML = `
      <!-- Floating Top Bar / Title -->
      <div class="top-bar-overlay">
        <div class="brand-badge">
          <div class="brand-dot"></div>
          <span class="brand-title">Marvelous Marble</span>
          <span class="brand-sub">Live Earth</span>
        </div>
        <div class="top-actions">
          <button id="btnTogglePixel" class="action-pill-btn" title="Toggle Pixel Phone Frame">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z"/></svg>
            <span>Pixel View</span>
          </button>
          <button id="btnHideUi" class="action-pill-btn" title="Wallpaper Mode (Hide UI)">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>
            <span>Full Wallpaper</span>
          </button>
        </div>
      </div>

      <!-- Main Controls Sidebar / Floating Card -->
      <div class="control-card glass-panel" id="mainControlCard">
        <div class="card-header">
          <div class="header-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#3ea6ff"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 0-7 17.1L12 12V2z" fill="#1a73e8"/></svg>
          </div>
          <div>
            <h2 class="card-title">Wallpaper Controls</h2>
            <p class="card-subtitle">Real-time Earth & Atmospheric Physics</p>
          </div>
          <button id="btnMinimize" class="icon-btn" title="Minimize Panel">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13H5v-2h14v2z"/></svg>
          </button>
        </div>

        <div class="card-content">
          <!-- Primary Action: Location & Cloud Sync -->
          <div class="control-section highlight-section">
            <button id="btnSyncAll" class="btn-primary-sync">
              <div class="sync-icon-container">
                <svg id="syncIcon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
                </svg>
              </div>
              <div class="sync-text-group">
                <span class="sync-title">Location & Cloud Sync</span>
                <span class="sync-sub" id="syncStatusText">Orient to current GPS & live clouds</span>
              </div>
            </button>
            
            <button id="btnApplyWallpaper" class="btn-primary-wallpaper hidden">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z"/></svg>
              <span>Set as Live Wallpaper</span>
            </button>

            <div class="sync-meta-badge" id="syncMetaBadge">
              <span class="meta-dot"></span>
              <span id="syncMetaText">Ready • Click sync to align solar position</span>
            </div>
          </div>

          <!-- Spin Speed Section -->
          <div class="control-section">
            <div class="section-label-row">
              <label for="spinSlider" class="section-label">Earth Spin Speed</label>
              <span class="value-badge" id="spinValueBadge">1.0x (Real-time)</span>
            </div>
            <div class="slider-container">
              <input type="range" id="spinSlider" min="0" max="60" step="0.5" value="1.0" class="styled-slider" />
            </div>
            <div class="quick-preset-chips">
              <button class="chip-btn active" data-speed="1.0">1x (Real-time)</button>
              <button class="chip-btn" data-speed="0">0x (Static)</button>
              <button class="chip-btn" data-speed="12.0">12x (Drift)</button>
              <button class="chip-btn" data-speed="40.0">40x (Cinematic)</button>
            </div>
          </div>

          <!-- Camera Framing & Zoom Section -->
          <div class="control-section">
            <div class="section-label-row">
              <label for="zoomSlider" class="section-label">Camera Framing & Zoom</label>
              <span class="value-badge" id="zoomValueBadge">1.0x (Pixel Fit)</span>
            </div>
            <div class="slider-container">
              <input type="range" id="zoomSlider" min="0.25" max="2.0" step="0.05" value="1.0" class="styled-slider" />
            </div>
            <div class="quick-preset-chips">
              <button class="chip-btn chip-zoom" data-zoom="0.25">0.25x (Cosmos)</button>
              <button class="chip-btn chip-zoom" data-zoom="0.5">0.5x (Deep Space)</button>
              <button class="chip-btn chip-zoom" data-zoom="0.75">0.75x (Wide)</button>
              <button class="chip-btn chip-zoom active" data-zoom="1.0">1.0x (Pixel)</button>
              <button class="chip-btn chip-zoom" data-zoom="1.4">1.4x (Medium)</button>
              <button class="chip-btn chip-zoom" data-zoom="1.8">1.8x (Close)</button>
            </div>

            <div class="toggle-switch-row" style="margin-top: 12px;">
              <span class="sub-label">📐 23.4° Axial Tilt</span>
              <label class="switch">
                <input type="checkbox" id="toggleAxialTilt" checked />
                <span class="slider-switch"></span>
              </label>
            </div>
          </div>

          <!-- Location Selector Section -->
          <div class="control-section">
            <div class="section-label-row">
              <label for="locationSelect" class="section-label">Target Location</label>
            </div>
            <select id="locationSelect" class="styled-select">
              ${POPULAR_LOCATIONS.map(loc => `
                <option value="${loc.name}" ${loc.name === 'My Location' ? 'selected' : ''}>
                  ${loc.name}
                </option>
              `).join('')}
            </select>
          </div>

          <!-- Cloud Structure & Provider Section -->
          <div class="control-section">
            <div class="section-label-row">
              <label for="cloudPresetSelect" class="section-label">Cloud Pattern & Provider</label>
              <button id="btnFetchGibs" class="text-action-btn" title="Fetch live satellite from NASA GIBS">
                <span>🛰️ Fetch NASA Live</span>
              </button>
            </div>
            <select id="cloudPresetSelect" class="styled-select">
              ${CLOUD_PRESETS.map(preset => `
                <option value="${preset.id}">${preset.name}</option>
              `).join('')}
            </select>
            <p class="preset-description" id="cloudPresetDesc">${CLOUD_PRESETS[0].description}</p>
            
            <div class="sub-sliders">
              <div class="sub-slider-row">
                <span class="sub-label">Cloud Opacity</span>
                <input type="range" id="cloudOpacitySlider" min="0.2" max="1.0" step="0.05" value="0.95" class="styled-slider-mini" />
              </div>
              <div class="sub-slider-row">
                <span class="sub-label">Shadow Depth</span>
                <input type="range" id="cloudShadowSlider" min="0.0" max="1.0" step="0.05" value="0.68" class="styled-slider-mini" />
              </div>
              <div class="toggle-switch-row">
                <span class="sub-label">⚡ Storm Lightning</span>
                <label class="switch">
                  <input type="checkbox" id="toggleLightning" checked />
                  <span class="slider-switch"></span>
                </label>
              </div>
            </div>
          </div>

          <!-- Solar Lighting & Time of Day -->
          <div class="control-section">
            <div class="section-label-row">
              <label class="section-label">Lighting & Sun Mode</label>
              <span class="value-badge" id="sunModeBadge">Real-time Solar UTC</span>
            </div>
            <div class="segmented-control">
              <button class="segment-btn active" data-sunmode="realtime">Live UTC</button>
              <button class="segment-btn" data-sunmode="manual">Manual Scrubber</button>
              <button class="segment-btn" data-sunmode="orbit">Orbit</button>
            </div>

            <div id="manualTimeRow" class="manual-time-container hidden">
              <div class="section-label-row">
                <span class="sub-label">Time of Day (Solar Hour)</span>
                <span class="value-badge" id="solarHourBadge">12:00 (Noon)</span>
              </div>
              <input type="range" id="timeScrubber" min="0" max="24" step="0.2" value="12" class="styled-slider" />
            </div>

            <div class="toggle-switch-row" style="margin-top: 10px;">
              <span class="sub-label">☀️ Time-of-Day Orbital Motion</span>
              <label class="switch">
                <input type="checkbox" id="toggleDiurnalMotion" checked />
                <span class="slider-switch"></span>
              </label>
            </div>
          </div>

          <!-- Fine Atmosphere Controls Accordion -->
          <details class="control-accordion">
            <summary class="accordion-summary">
              <span>Atmospheric & Night Shader Tuning</span>
              <svg class="chevron-icon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"/></svg>
            </summary>
            <div class="accordion-content">
              <div class="sub-slider-row">
                <span class="sub-label">Atmospheric Glow</span>
                <input type="range" id="atmosDensitySlider" min="0.4" max="2.0" step="0.1" value="1.05" class="styled-slider-mini" />
              </div>
              <div class="sub-slider-row">
                <span class="sub-label">City Night Lights</span>
                <input type="range" id="nightLightsSlider" min="0.0" max="2.5" step="0.1" value="1.2" class="styled-slider-mini" />
              </div>
              <div class="sub-slider-row">
                <span class="sub-label">Daylight Brightness</span>
                <input type="range" id="dayBrightnessSlider" min="0.5" max="2.0" step="0.05" value="1.05" class="styled-slider-mini" />
              </div>
              <div class="sub-slider-row">
                <span class="sub-label">⚡ Storm Lightning</span>
                <input type="range" id="lightningFreqSlider" min="0.0" max="3.0" step="0.2" value="1.2" class="styled-slider-mini" />
              </div>
            </div>
          </details>
        </div>
      </div>

      <!-- Floating Unhide Button when UI is hidden -->
      <button id="btnFloatingShowUi" class="floating-show-btn hidden" title="Show Controls">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>
      </button>
    `;

    this.container.appendChild(this.domElement);
    this.bindEvents();
    this.syncFromEngine();
  }

  syncFromEngine() {
    const el = this.domElement;
    if (!el || !this.engine) return;

    const s = this.engine.getSettings();

    // Spin
    const spinSlider = el.querySelector('#spinSlider');
    const spinValueBadge = el.querySelector('#spinValueBadge');
    const chipBtns = el.querySelectorAll('.chip-btn:not(.chip-zoom)');
    if (spinSlider) spinSlider.value = s.spinSpeed;
    if (spinValueBadge) {
      if (s.spinSpeed === 0) spinValueBadge.textContent = '0x (Static / Paused)';
      else if (s.spinSpeed === 1) spinValueBadge.textContent = '1.0x (Real-time 24h)';
      else spinValueBadge.textContent = `${s.spinSpeed}x (${s.spinSpeed > 25 ? 'Cinematic' : 'Fast'})`;
    }
    chipBtns.forEach(btn => {
      btn.classList.toggle('active', Math.abs(parseFloat(btn.dataset.speed) - s.spinSpeed) < 0.1);
    });

    // Zoom
    const zoomSlider = el.querySelector('#zoomSlider');
    const zoomValueBadge = el.querySelector('#zoomValueBadge');
    const zoomChips = el.querySelectorAll('.chip-zoom');
    if (zoomSlider) zoomSlider.value = s.zoom;
    if (zoomValueBadge) {
      if (s.zoom === 1.0) zoomValueBadge.textContent = '1.0x (Pixel Fit)';
      else if (s.zoom < 1.0) zoomValueBadge.textContent = `${s.zoom.toFixed(2)}x (Wide Planetary)`;
      else zoomValueBadge.textContent = `${s.zoom.toFixed(2)}x (Continental Close)`;
    }
    zoomChips.forEach(btn => {
      btn.classList.toggle('active', Math.abs(parseFloat(btn.dataset.zoom) - s.zoom) < 0.04);
    });

    // Cloud preset
    const cloudPresetSelect = el.querySelector('#cloudPresetSelect');
    if (cloudPresetSelect && s.cloudPreset) {
      cloudPresetSelect.value = s.cloudPreset;
      const preset = CLOUD_PRESETS.find(p => p.id === s.cloudPreset);
      const descEl = el.querySelector('#cloudPresetDesc');
      if (preset && descEl) descEl.textContent = preset.description;
    }

    // Cloud sliders
    const cloudOpacitySlider = el.querySelector('#cloudOpacitySlider');
    if (cloudOpacitySlider) cloudOpacitySlider.value = s.cloudOpacity;

    const cloudShadowSlider = el.querySelector('#cloudShadowSlider');
    if (cloudShadowSlider) cloudShadowSlider.value = s.cloudShadowIntensity;

    // Lightning
    const toggleLightning = el.querySelector('#toggleLightning');
    if (toggleLightning) toggleLightning.checked = s.lightningEnabled;

    const lightningFreqSlider = el.querySelector('#lightningFreqSlider');
    if (lightningFreqSlider) {
      lightningFreqSlider.value = s.lightningFrequency;
      lightningFreqSlider.disabled = !s.lightningEnabled;
      lightningFreqSlider.style.opacity = s.lightningEnabled ? '1.0' : '0.4';
    }

    // Atmosphere & Shaders
    const atmosDensitySlider = el.querySelector('#atmosDensitySlider');
    if (atmosDensitySlider) atmosDensitySlider.value = s.atmosDensity;

    const nightLightsSlider = el.querySelector('#nightLightsSlider');
    if (nightLightsSlider) nightLightsSlider.value = s.nightLightsIntensity;

    const dayBrightnessSlider = el.querySelector('#dayBrightnessSlider');
    if (dayBrightnessSlider) dayBrightnessSlider.value = s.dayBrightness;

    // Sun Mode & diurnal
    const segmentBtns = el.querySelectorAll('.segment-btn');
    const sunModeBadge = el.querySelector('#sunModeBadge');
    const manualTimeRow = el.querySelector('#manualTimeRow');
    const timeScrubber = el.querySelector('#timeScrubber');
    const solarHourBadge = el.querySelector('#solarHourBadge');
    const toggleDiurnalMotion = el.querySelector('#toggleDiurnalMotion');

    if (toggleDiurnalMotion) toggleDiurnalMotion.checked = s.enableDiurnalMotion;

    segmentBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.sunmode === s.sunMode);
    });

    if (sunModeBadge) {
      if (s.sunMode === 'realtime') sunModeBadge.textContent = 'Real-time Solar UTC';
      else if (s.sunMode === 'manual') sunModeBadge.textContent = 'Manual Solar Scrubber';
      else if (s.sunMode === 'orbit') sunModeBadge.textContent = 'Continuous Sun Orbit';
    }

    if (manualTimeRow) {
      manualTimeRow.classList.toggle('hidden', s.sunMode !== 'manual');
    }

    if (timeScrubber) {
      timeScrubber.value = s.manualSunHour;
      const h = Math.floor(s.manualSunHour);
      const m = Math.floor((s.manualSunHour - h) * 60);
      const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      if (solarHourBadge) {
        solarHourBadge.textContent = `${timeStr} (${h < 6 || h >= 18 ? 'Night/Dawn' : 'Daylight'})`;
      }
    }
  }

  bindEvents() {
    const el = this.domElement;

    // Spin Speed Slider
    const spinSlider = el.querySelector('#spinSlider');
    const spinValueBadge = el.querySelector('#spinValueBadge');
    const chipBtns = el.querySelectorAll('.chip-btn:not(.chip-zoom)');

    const updateSpinUI = (val) => {
      spinSlider.value = val;
      if (val === 0) {
        spinValueBadge.textContent = '0x (Static / Paused)';
      } else if (val === 1) {
        spinValueBadge.textContent = '1.0x (Real-time 24h)';
      } else {
        spinValueBadge.textContent = `${val}x (${val > 25 ? 'Cinematic' : 'Fast'})`;
      }

      chipBtns.forEach(btn => {
        btn.classList.toggle('active', Math.abs(parseFloat(btn.dataset.speed) - val) < 0.1);
      });
      this.engine.setSpinSpeed(val, true);
    };

    spinSlider.addEventListener('input', (e) => {
      updateSpinUI(parseFloat(e.target.value));
    });

    chipBtns.forEach(btn => {
      if (btn.dataset.speed !== undefined) {
        btn.addEventListener('click', () => {
          updateSpinUI(parseFloat(btn.dataset.speed));
        });
      }
    });

    // Zoom Slider & Chips
    const zoomSlider = el.querySelector('#zoomSlider');
    const zoomValueBadge = el.querySelector('#zoomValueBadge');
    const zoomChips = el.querySelectorAll('.chip-zoom');

    const updateZoomUI = (val) => {
      if (zoomSlider) zoomSlider.value = val;
      if (zoomValueBadge) {
        if (val === 1.0) {
          zoomValueBadge.textContent = '1.0x (Pixel Fit)';
        } else if (val <= 0.35) {
          zoomValueBadge.textContent = `${val.toFixed(2)}x (Deep Cosmos)`;
        } else if (val <= 0.6) {
          zoomValueBadge.textContent = `${val.toFixed(2)}x (Deep Space)`;
        } else if (val < 1.0) {
          zoomValueBadge.textContent = `${val.toFixed(2)}x (Wide Planetary)`;
        } else {
          zoomValueBadge.textContent = `${val.toFixed(2)}x (Continental Close)`;
        }
      }

      zoomChips.forEach(btn => {
        btn.classList.toggle('active', Math.abs(parseFloat(btn.dataset.zoom) - val) < 0.04);
      });

      this.engine.setZoom(val, true);
    };

    if (zoomSlider) {
      zoomSlider.addEventListener('input', (e) => {
        updateZoomUI(parseFloat(e.target.value));
      });
    }

    zoomChips.forEach(btn => {
      btn.addEventListener('click', () => {
        updateZoomUI(parseFloat(btn.dataset.zoom));
      });
    });

    const toggleAxialTilt = el.querySelector('#toggleAxialTilt');
    if (toggleAxialTilt) {
      toggleAxialTilt.checked = this.engine.enableAxialTilt;
      toggleAxialTilt.addEventListener('change', (e) => {
        this.engine.setAxialTilt(e.target.checked, true);
      });
    }

    // Primary Sync Button (Location & Cloud Sync)
    const btnSync = el.querySelector('#btnSyncAll');
    const syncIcon = el.querySelector('#syncIcon');
    const syncStatusText = el.querySelector('#syncStatusText');
    const syncMetaText = el.querySelector('#syncMetaText');

    // Android Live Wallpaper Intent Button
    const btnApplyWallpaper = el.querySelector('#btnApplyWallpaper');
    if (btnApplyWallpaper) {
      if (window.AndroidApp && typeof window.AndroidApp.applyLiveWallpaper === 'function') {
        btnApplyWallpaper.classList.remove('hidden');
      }
      btnApplyWallpaper.addEventListener('click', () => {
        if (window.AndroidApp && typeof window.AndroidApp.applyLiveWallpaper === 'function') {
          window.AndroidApp.applyLiveWallpaper();
        } else {
          alert('To set as live wallpaper on Android, open the Marvelous Marble app on your phone and tap Set Live Wallpaper!');
        }
      });
    }

    this.updateStatusBadge = (cityName, lat, lon) => {
      if (lat != null && lon != null) {
        const latStr = Math.abs(lat).toFixed(1) + (lat >= 0 ? '°N' : '°S');
        const lonStr = Math.abs(lon).toFixed(1) + (lon >= 0 ? '°E' : '°W');
        syncStatusText.textContent = `Focused on ${cityName} (${latStr}, ${lonStr})`;
        syncMetaText.textContent = `Live GPS • Subsolar aligned • Local weather active`;
      }
    };

    btnSync.addEventListener('click', async () => {
      syncIcon.classList.add('spinning');
      syncStatusText.textContent = 'Acquiring GPS & Live Clouds...';
      btnSync.disabled = true;

      try {
        const res = await this.engine.syncLocationAndClouds();
        const latStr = Math.abs(res.location.latitude).toFixed(1) + (res.location.latitude >= 0 ? '°N' : '°S');
        const lonStr = Math.abs(res.location.longitude).toFixed(1) + (res.location.longitude >= 0 ? '°E' : '°W');
        
        syncStatusText.textContent = `Synced to ${res.location.city} (${latStr}, ${lonStr})`;
        syncMetaText.textContent = `Synced • UTC ${res.timestamp.toUTCString().slice(17, 22)} • Satellite clouds active`;
        this.engine.saveSettings({ location: res.location });
      } catch (err) {
        syncStatusText.textContent = 'Sync completed with fallback coordinates';
        syncMetaText.textContent = 'Synced with standard atmospheric data';
      } finally {
        syncIcon.classList.remove('spinning');
        btnSync.disabled = false;
      }
    });

    // Location Dropdown
    const locSelect = el.querySelector('#locationSelect');
    locSelect.addEventListener('change', (e) => {
      const locName = e.target.value;
      const target = POPULAR_LOCATIONS.find(l => l.name === locName);
      if (target) {
        if (target.isCurrent) {
          btnSync.click();
        } else {
          this.engine.syncLocation(target.lat, target.lon, target.name);
          syncMetaText.textContent = `Centered on ${target.name} • Solar aligned`;
          this.engine.saveSettings({ location: { lat: target.lat, lon: target.lon, city: target.name } });
        }
      }
    });

    // Cloud Preset Selector
    const cloudPresetSelect = el.querySelector('#cloudPresetSelect');
    const cloudPresetDesc = el.querySelector('#cloudPresetDesc');
    cloudPresetSelect.addEventListener('change', async (e) => {
      const presetId = e.target.value;
      const preset = CLOUD_PRESETS.find(p => p.id === presetId);
      if (preset) {
        cloudPresetDesc.textContent = preset.description;
        await this.engine.loadCloudPreset(presetId, true);
      }
    });

    // Fetch Live GIBS Button
    const btnFetchGibs = el.querySelector('#btnFetchGibs');
    btnFetchGibs.addEventListener('click', async () => {
      btnFetchGibs.disabled = true;
      cloudPresetDesc.textContent = 'Fetching real-time composite from NASA GIBS MODIS Terra...';
      const success = await this.engine.syncLiveClouds();
      if (success) {
        cloudPresetDesc.textContent = 'Live NASA satellite imagery active.';
      } else {
        cloudPresetDesc.textContent = 'Using cached satellite cloud archive.';
      }
      btnFetchGibs.disabled = false;
    });

    // Cloud Opacity & Shadow Sliders
    const cloudOpacitySlider = el.querySelector('#cloudOpacitySlider');
    cloudOpacitySlider.addEventListener('input', (e) => {
      this.engine.setCloudOpacity(parseFloat(e.target.value), true);
    });

    const cloudShadowSlider = el.querySelector('#cloudShadowSlider');
    cloudShadowSlider.addEventListener('input', (e) => {
      this.engine.setCloudShadow(parseFloat(e.target.value), true);
    });

    // Sun Mode Segments
    const segmentBtns = el.querySelectorAll('.segment-btn');
    const sunModeBadge = el.querySelector('#sunModeBadge');
    const manualTimeRow = el.querySelector('#manualTimeRow');
    const timeScrubber = el.querySelector('#timeScrubber');
    const solarHourBadge = el.querySelector('#solarHourBadge');

    segmentBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        segmentBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const mode = btn.dataset.sunmode;
        this.engine.setSunMode(mode, true);

        if (mode === 'realtime') {
          sunModeBadge.textContent = 'Real-time Solar UTC';
          manualTimeRow.classList.add('hidden');
        } else if (mode === 'manual') {
          sunModeBadge.textContent = 'Manual Solar Scrubber';
          manualTimeRow.classList.remove('hidden');
          this.engine.setManualSunHour(parseFloat(timeScrubber.value), true);
        } else if (mode === 'orbit') {
          sunModeBadge.textContent = 'Continuous Sun Orbit';
          manualTimeRow.classList.add('hidden');
        }
      });
    });

    timeScrubber.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      const h = Math.floor(val);
      const m = Math.floor((val - h) * 60);
      const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      solarHourBadge.textContent = `${timeStr} (${h < 6 || h >= 18 ? 'Night/Dawn' : 'Daylight'})`;
      this.engine.setManualSunHour(val, true);
    });

    const toggleDiurnalMotion = el.querySelector('#toggleDiurnalMotion');
    if (toggleDiurnalMotion) {
      toggleDiurnalMotion.checked = this.engine.enableDiurnalMotion;
      toggleDiurnalMotion.addEventListener('change', (e) => {
        this.engine.setDiurnalMotion(e.target.checked, true);
      });
    }

    // Atmosphere & Shader Fine Sliders
    const atmosDensitySlider = el.querySelector('#atmosDensitySlider');
    atmosDensitySlider.addEventListener('input', (e) => {
      this.engine.setAtmosDensity(parseFloat(e.target.value), true);
    });

    const nightLightsSlider = el.querySelector('#nightLightsSlider');
    nightLightsSlider.addEventListener('input', (e) => {
      this.engine.setNightLights(parseFloat(e.target.value), true);
    });

    const dayBrightnessSlider = el.querySelector('#dayBrightnessSlider');
    dayBrightnessSlider.addEventListener('input', (e) => {
      this.engine.setDayBrightness(parseFloat(e.target.value), true);
    });

    const toggleLightning = el.querySelector('#toggleLightning');
    const lightningFreqSlider = el.querySelector('#lightningFreqSlider');

    if (toggleLightning) {
      toggleLightning.addEventListener('change', (e) => {
        const isEnabled = e.target.checked;
        this.engine.setLightningEnabled(isEnabled, true);
        if (lightningFreqSlider) {
          lightningFreqSlider.disabled = !isEnabled;
          lightningFreqSlider.style.opacity = isEnabled ? '1.0' : '0.4';
        }
      });
    }

    if (lightningFreqSlider) {
      lightningFreqSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (val <= 0.01) {
          this.engine.setLightningEnabled(false, true);
          if (toggleLightning) toggleLightning.checked = false;
        } else {
          this.engine.setLightningEnabled(true, false);
          this.engine.setLightningFrequency(val, true);
          if (toggleLightning) toggleLightning.checked = true;
        }
      });
    }

    // Pixel Phone Frame Toggle
    const btnTogglePixel = el.querySelector('#btnTogglePixel');
    btnTogglePixel.addEventListener('click', () => {
      const isVisible = this.pixelFrame.toggle();
      btnTogglePixel.classList.toggle('active', isVisible);
    });

    // Hide UI / Fullscreen Wallpaper Mode
    const mainControlCard = el.querySelector('#mainControlCard');
    const topBarOverlay = el.querySelector('.top-bar-overlay');
    const btnHideUi = el.querySelector('#btnHideUi');
    const btnFloatingShowUi = el.querySelector('#btnFloatingShowUi');
    const btnMinimize = el.querySelector('#btnMinimize');

    const toggleUi = (show) => {
      mainControlCard.classList.toggle('hidden', !show);
      topBarOverlay.classList.toggle('hidden', !show);
      btnFloatingShowUi.classList.toggle('hidden', show);
    };

    btnHideUi.addEventListener('click', () => toggleUi(false));
    btnMinimize.addEventListener('click', () => toggleUi(false));
    btnFloatingShowUi.addEventListener('click', () => toggleUi(true));
  }
}
