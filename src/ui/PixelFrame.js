/**
 * Pixel Device Simulation Overlay
 * Renders an authentic Google Pixel interface overlay with At a Glance widget,
 * Material You clock, and search pill for live wallpaper preview.
 */

export class PixelFrame {
  constructor(container) {
    this.container = container;
    this.isVisible = false;
    this.domElement = null;
    this.init();
  }

  init() {
    this.domElement = document.createElement('div');
    this.domElement.className = 'pixel-device-frame hidden';
    this.domElement.innerHTML = `
      <div class="pixel-bezel">
        <div class="pixel-speaker"></div>
        <div class="pixel-camera-punchhole"></div>
        
        <!-- Status Bar -->
        <div class="pixel-status-bar">
          <span class="pixel-status-time" id="pixelStatusTime">12:00</span>
          <div class="pixel-status-icons">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3C7.03 3 2.76 5.09 0 8.35L12 23 24 8.35C21.24 5.09 16.97 3 12 3z"/></svg>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M2 22h20V2z"/></svg>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M15.67 4H14V2h-4v2H8.33C7.6 4 7 4.6 7 5.33v15.33C7 21.4 7.6 22 8.34 22h7.32c.74 0 1.34-.6 1.34-1.33V5.33C17 4.6 16.4 4 15.67 4z"/></svg>
          </div>
        </div>

        <!-- At a Glance Widget -->
        <div class="pixel-at-a-glance">
          <div class="at-a-glance-date" id="pixelDate">Monday, Aug 17</div>
          <div class="at-a-glance-weather">
            <span id="pixelWeatherIcon">☀️</span>
            <span id="pixelTemp">72°F</span>
            <span class="at-a-glance-condition" id="pixelCondition">Clear</span>
          </div>
        </div>

        <!-- Center Screen Area (transparent to reveal 3D live wallpaper) -->
        <div class="pixel-screen-viewport"></div>

        <!-- Bottom Search Bar & App Dock -->
        <div class="pixel-dock">
          <div class="pixel-search-bar">
            <div class="google-g-logo">
              <svg viewBox="0 0 24 24" width="18" height="18">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.4 7.34 24 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.6 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
            </div>
            <div class="search-text">Search...</div>
            <div class="search-actions">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#5f6368"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/></svg>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#5f6368"><circle cx="12" cy="12" r="3.2"/><path d="M9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/></svg>
            </div>
          </div>

          <div class="pixel-app-icons">
            <div class="pixel-icon-btn phone-icon"><svg viewBox="0 0 24 24" fill="#fff" width="20" height="20"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg></div>
            <div class="pixel-icon-btn messages-icon"><svg viewBox="0 0 24 24" fill="#fff" width="20" height="20"><path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z"/></svg></div>
            <div class="pixel-icon-btn chrome-icon"><svg viewBox="0 0 24 24" fill="#fff" width="20" height="20"><circle cx="12" cy="12" r="10" fill="#fff"/><circle cx="12" cy="12" r="4" fill="#1a73e8"/></svg></div>
            <div class="pixel-icon-btn camera-icon"><svg viewBox="0 0 24 24" fill="#fff" width="20" height="20"><path d="M12 12m-3.2 0a3.2 3.2 0 1 0 6.4 0 3.2 3.2 0 1 0 -6.4 0M9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9z"/></svg></div>
          </div>
        </div>
      </div>
    `;

    this.container.appendChild(this.domElement);
    this.updateClock();
    setInterval(() => this.updateClock(), 1000);
  }

  updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');
    const statusTimeEl = this.domElement.querySelector('#pixelStatusTime');
    if (statusTimeEl) statusTimeEl.textContent = `${hours}:${mins}`;

    const dateOptions = { weekday: 'short', month: 'short', day: 'numeric' };
    const dateStr = now.toLocaleDateString('en-US', dateOptions);
    const dateEl = this.domElement.querySelector('#pixelDate');
    if (dateEl) dateEl.textContent = dateStr;
  }

  toggle() {
    this.isVisible = !this.isVisible;
    if (this.isVisible) {
      this.domElement.classList.remove('hidden');
    } else {
      this.domElement.classList.add('hidden');
    }
    return this.isVisible;
  }
}
