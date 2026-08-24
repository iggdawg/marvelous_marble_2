/**
 * Earth 3D Engine
 * Orchestrates Three.js rendering, custom GLSL shaders, camera framing,
 * atmospheric physics, solar positioning, cloud layer simulation, and global lightning.
 */

import * as THREE from '../../vendor/three.module.js';
import { OrbitControls } from '../../vendor/OrbitControls.js';
import { EarthVertexShader, EarthFragmentShader } from '../shaders/earthShaders.js';
import { AtmosphereVertexShader, AtmosphereFragmentShader } from '../shaders/atmosphereShader.js';
import { CloudVertexShader, CloudFragmentShader } from '../shaders/cloudShaders.js';
import { StarVertexShader, StarFragmentShader } from '../shaders/starShader.js';
import { SolarCalculator } from '../utils/solar.js';
import { CloudProcessor } from '../utils/cloudProcessor.js';
import { GeolocationService } from '../utils/geolocation.js';
import { LightningManager } from '../utils/lightning.js';

export class EarthEngine {
  constructor(canvasContainer) {
    this.container = canvasContainer;
    this.width = canvasContainer.clientWidth || window.innerWidth;
    this.height = canvasContainer.clientHeight || window.innerHeight;

    // Core 3D parameters
    this.earthRadius = 5.0;
    this.cloudRadius = 5.035;
    this.atmosphereRadius = 5.15;
    this.axialTiltDeg = 23.44;
    this.enableAxialTilt = true;

    // State parameters
    this.spinSpeed = 1.0;
    this.cameraZoom = 1.0;
    this.baseRotationSpeed = (2 * Math.PI) / (86400 * 60);
    this.isSpinning = true;
    this.enableDiurnalMotion = true;
    this.sunMode = 'realtime';
    this.manualSunHour = 12.0;
    this.currentLocation = { lat: 40.7128, lon: -74.0060, city: 'Locating...' };
    this.currentCloudPreset = 'nasa-seamless-hd';
    this.onLocationChange = null;

    // Easing and transition state
    this.targetRotation = null;
    this.rotationTransitionProgress = 1.0;
    this.transitionSpeed = 1.0;
    this.wallpaperOffset = 0;
    this.targetWallpaperOffset = 0;
    this.lastAppliedWallpaperOffset = 0;

    // Submodules
    this.cloudProcessor = new CloudProcessor();
    this.textureLoader = new THREE.TextureLoader();
    this.lightningManager = new LightningManager(this.earthRadius);

    // Default 1x1 fallback textures
    this.defaultTexture = this.createSolidTexture(30, 60, 120, 255);
    this.defaultNightTexture = this.createSolidTexture(0, 0, 0, 255);
    this.defaultSpecTexture = this.createSolidTexture(255, 255, 255, 255);
    this.defaultCloudTexture = this.createSolidTexture(255, 255, 255, 0);

    // Solar vectors
    this.localSunDirection = new THREE.Vector3(1, 0, 0);
    this.sunDirection = new THREE.Vector3(1, 0.2, 0.8).normalize();

    // Initialize 3D scene
    this.initScene();
    this.initStarfield();
    this.initEarth();
    this.initClouds();
    this.initAtmosphere();
    this.initControls();
    this.initEvents();

    // Load initial persisted settings from Android SharedPreferences or localStorage
    this.loadSavedSettings();

    // Immediately focus on user's GPS coordinates upon opening (if no custom location was saved)
    if (!this.hasSavedLocation) {
      this.focusOnUserLocation(false);
    }

    // Start render loop
    this.clock = new THREE.Clock();
    this.animate = this.animate.bind(this);
    this.animationFrameId = requestAnimationFrame(this.animate);
  }

  createSolidTexture(r, g, b, a) {
    const data = new Uint8Array([r, g, b, a]);
    const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    tex.needsUpdate = true;
    return tex;
  }

  initScene() {
    this.scene = new THREE.Scene();

    const aspect = this.width / this.height;
    const baseDist = aspect < 1.0 ? 18.0 : 14.5;

    this.camera = new THREE.PerspectiveCamera(
      38,
      aspect,
      0.1,
      1000
    );
    this.camera.position.set(0, 0, baseDist / (this.cameraZoom || 1.0));

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
      preserveDrawingBuffer: true
    });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.0));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.container.appendChild(this.renderer.domElement);

    // Master Tilt Group
    this.tiltGroup = new THREE.Group();
    this.tiltGroup.rotation.z = this.enableAxialTilt ? (this.axialTiltDeg * Math.PI) / 180 : 0.0;
    this.scene.add(this.tiltGroup);

    // Earth Rotating Group inside Tilt Group
    this.earthGroup = new THREE.Group();
    this.tiltGroup.add(this.earthGroup);

    this.updateSunPosition();
  }

  initStarfield() {
    const starGeo = new THREE.SphereGeometry(150, 32, 32);
    const starMat = new THREE.ShaderMaterial({
      vertexShader: StarVertexShader,
      fragmentShader: StarFragmentShader,
      side: THREE.BackSide,
      depthWrite: false
    });
    this.starfield = new THREE.Mesh(starGeo, starMat);
    this.scene.add(this.starfield);
  }

  initEarth() {
    const earthGeo = new THREE.SphereGeometry(this.earthRadius, 128, 128);
    const maxAniso = this.renderer ? this.renderer.capabilities.getMaxAnisotropy() : 8;

    const dayTex = this.textureLoader.load(
      './assets/textures/earth_day_pure_5400.jpg',
      (tex) => {
        tex.anisotropy = maxAniso;
        tex.generateMipmaps = true;
        tex.needsUpdate = true;
      },
      undefined,
      () => { console.warn('Could not load earth_day_pure_5400.jpg, using default'); }
    );
    dayTex.colorSpace = THREE.SRGBColorSpace;
    dayTex.anisotropy = maxAniso;

    const nightTex = this.textureLoader.load(
      './assets/textures/earth_night_hd.jpg',
      (tex) => {
        tex.anisotropy = maxAniso;
        tex.generateMipmaps = true;
        tex.needsUpdate = true;
      },
      undefined,
      () => { console.warn('Could not load earth_night_hd.jpg, using default'); }
    );
    nightTex.colorSpace = THREE.SRGBColorSpace;
    nightTex.anisotropy = maxAniso;

    const specTex = this.textureLoader.load('./assets/textures/earth_specular_2k.png', (tex) => {
      tex.anisotropy = maxAniso;
    });

    this.earthUniforms = {
      dayMap: { value: dayTex || this.defaultTexture },
      nightMap: { value: nightTex || this.defaultNightTexture },
      specularMap: { value: specTex || this.defaultSpecTexture },
      cloudMap: { value: this.defaultCloudTexture },
      localSunDirection: { value: this.localSunDirection },
      sunDirection: { value: this.sunDirection },
      lightningData: { value: this.lightningManager.uniformArray },
      cloudShadowIntensity: { value: 0.68 },
      cloudShadowOffset: { value: 1.2 },
      nightLightsIntensity: { value: 1.2 },
      atmosphereTintStrength: { value: 0.25 },
      dayBrightness: { value: 1.05 }
    };

    this.earthMat = new THREE.ShaderMaterial({
      vertexShader: EarthVertexShader,
      fragmentShader: EarthFragmentShader,
      uniforms: this.earthUniforms,
      transparent: false
    });

    this.earthMesh = new THREE.Mesh(earthGeo, this.earthMat);
    this.earthGroup.add(this.earthMesh);
  }

  initClouds() {
    const cloudGeo = new THREE.SphereGeometry(this.cloudRadius, 128, 128);

    this.cloudUniforms = {
      cloudMap: { value: this.defaultCloudTexture },
      localSunDirection: { value: this.localSunDirection },
      sunDirection: { value: this.sunDirection },
      lightningData: { value: this.lightningManager.uniformArray },
      cloudOpacity: { value: 0.95 },
      cloudBrightness: { value: 1.12 },
      cloudScatter: { value: 0.4 },
      cloudColor: { value: new THREE.Color(0xffffff) }
    };

    this.cloudMat = new THREE.ShaderMaterial({
      vertexShader: CloudVertexShader,
      fragmentShader: CloudFragmentShader,
      uniforms: this.cloudUniforms,
      transparent: true,
      depthWrite: false
    });

    this.cloudMesh = new THREE.Mesh(cloudGeo, this.cloudMat);
    this.earthGroup.add(this.cloudMesh);

    // Load initial seamless NASA composite
    this.loadCloudPreset('nasa-seamless-hd');
  }

  initAtmosphere() {
    const atmosGeo = new THREE.SphereGeometry(this.atmosphereRadius, 64, 64);

    this.atmosUniforms = {
      sunDirection: { value: this.sunDirection },
      atmosphereColor: { value: new THREE.Color(0x3ea6ff) },
      sunsetColor: { value: new THREE.Color(0xff7733) },
      atmosphereDensity: { value: 1.05 },
      atmosphereGlowPower: { value: 4.8 },
      sunIntensity: { value: 1.2 }
    };

    this.atmosMat = new THREE.ShaderMaterial({
      vertexShader: AtmosphereVertexShader,
      fragmentShader: AtmosphereFragmentShader,
      uniforms: this.atmosUniforms,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      depthWrite: false
    });

    this.atmosMesh = new THREE.Mesh(atmosGeo, this.atmosMat);
    this.tiltGroup.add(this.atmosMesh);
  }

  initControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.enablePan = false;
    this.controls.minDistance = 6.0;
    this.controls.maxDistance = 120.0;
    this.controls.rotateSpeed = 0.6;
    this.controls.zoomSpeed = 0.8;
  }

  loadSavedSettings() {
    let savedSettings = null;
    try {
      if (window.AndroidWallpaper && typeof window.AndroidWallpaper.getWallpaperSettings === 'function') {
        const raw = window.AndroidWallpaper.getWallpaperSettings();
        if (raw && raw !== '{}') savedSettings = JSON.parse(raw);
      } else if (window.AndroidApp && typeof window.AndroidApp.getWallpaperSettings === 'function') {
        const raw = window.AndroidApp.getWallpaperSettings();
        if (raw && raw !== '{}') savedSettings = JSON.parse(raw);
      }
      if (!savedSettings) {
        const localRaw = localStorage.getItem('marvelous_marble_settings') || localStorage.getItem('marvelous_marble_zoom');
        if (localRaw) {
          try {
            savedSettings = JSON.parse(localRaw);
          } catch (e) {
            const z = parseFloat(localRaw);
            if (!isNaN(z)) savedSettings = { zoom: z };
          }
        }
      }
    } catch (e) {
      console.warn('Error reading saved settings:', e);
    }

    if (savedSettings && typeof savedSettings === 'object') {
      this.applySettings(savedSettings, false);
      if (savedSettings.location && savedSettings.location.lat !== undefined) {
        this.hasSavedLocation = true;
      }
    }
  }

  getSettings() {
    return {
      zoom: this.cameraZoom,
      spinSpeed: this.spinSpeed,
      lightningEnabled: this.lightningManager ? this.lightningManager.enabled : true,
      lightningFrequency: this.lightningManager ? this.lightningManager.frequency : 1.2,
      cloudOpacity: this.cloudUniforms?.cloudOpacity?.value ?? 0.95,
      cloudShadowIntensity: this.earthUniforms?.cloudShadowIntensity?.value ?? 0.68,
      cloudPreset: this.currentCloudPreset || 'nasa-seamless-hd',
      atmosDensity: this.atmosUniforms?.atmosphereDensity?.value ?? 1.05,
      nightLightsIntensity: this.earthUniforms?.nightLightsIntensity?.value ?? 1.2,
      dayBrightness: this.earthUniforms?.dayBrightness?.value ?? 1.05,
      sunMode: this.sunMode || 'realtime',
      manualSunHour: this.manualSunHour ?? 12.0,
      enableDiurnalMotion: this.enableDiurnalMotion ?? true,
      enableAxialTilt: this.enableAxialTilt ?? true,
      location: this.currentLocation || { lat: 40.7128, lon: -74.0060, city: 'New York' }
    };
  }

  saveSettings(partialSettings = {}) {
    this.applySettings(partialSettings, false);
    const full = this.getSettings();
    const jsonStr = JSON.stringify(full);

    try {
      localStorage.setItem('marvelous_marble_settings', jsonStr);
      localStorage.setItem('marvelous_marble_zoom', full.zoom.toString());
    } catch (e) {}

    if (window.AndroidApp && typeof window.AndroidApp.saveWallpaperSettings === 'function') {
      try {
        window.AndroidApp.saveWallpaperSettings(jsonStr);
      } catch (e) {
        console.warn('Error calling AndroidApp.saveWallpaperSettings:', e);
      }
    }

    if (window.AndroidApp && typeof window.AndroidApp.saveWallpaperZoom === 'function') {
      try {
        window.AndroidApp.saveWallpaperZoom(full.zoom);
      } catch (e) {}
    }
  }

  applySettings(settings, persist = false) {
    if (!settings) return;
    if (typeof settings === 'string') {
      try {
        settings = JSON.parse(settings);
      } catch (e) {
        return;
      }
    }

    if (settings.zoom !== undefined) {
      this.setZoom(settings.zoom, false);
    }

    if (settings.spinSpeed !== undefined) {
      this.setSpinSpeed(settings.spinSpeed, false);
    }

    if (settings.lightningEnabled !== undefined) {
      this.setLightningEnabled(settings.lightningEnabled, false);
    }

    if (settings.lightningFrequency !== undefined) {
      this.setLightningFrequency(settings.lightningFrequency, false);
    }

    if (settings.cloudOpacity !== undefined) {
      this.setCloudOpacity(settings.cloudOpacity, false);
    }

    if (settings.cloudShadowIntensity !== undefined) {
      this.setCloudShadow(settings.cloudShadowIntensity, false);
    }

    if (settings.cloudPreset && settings.cloudPreset !== this.currentCloudPreset) {
      this.currentCloudPreset = settings.cloudPreset;
      this.loadCloudPreset(settings.cloudPreset, false);
    }

    if (settings.atmosDensity !== undefined) {
      this.setAtmosDensity(settings.atmosDensity, false);
    }

    if (settings.nightLightsIntensity !== undefined) {
      this.setNightLights(settings.nightLightsIntensity, false);
    }

    if (settings.dayBrightness !== undefined) {
      this.setDayBrightness(settings.dayBrightness, false);
    }

    if (settings.sunMode !== undefined) {
      this.setSunMode(settings.sunMode, false);
    }

    if (settings.manualSunHour !== undefined) {
      this.setManualSunHour(settings.manualSunHour, false);
    }

    if (settings.enableDiurnalMotion !== undefined) {
      this.setDiurnalMotion(settings.enableDiurnalMotion, false);
    }

    if (settings.enableAxialTilt !== undefined) {
      this.setAxialTilt(settings.enableAxialTilt, false);
    }

    if (settings.location && settings.location.lat !== undefined && settings.location.lon !== undefined) {
      this.syncLocation(settings.location.lat, settings.location.lon, settings.location.city || '', 0.0);
    }

    if (persist) {
      this.saveSettings();
    }
  }

  setZoom(zoomFactor, persist = true) {
    this.cameraZoom = THREE.MathUtils.clamp(parseFloat(zoomFactor), 0.24, 2.5);
    const aspect = this.width / this.height;
    const baseDist = aspect < 1.0 ? 18.0 : 14.5;
    this.camera.position.z = baseDist / this.cameraZoom;

    if (persist) {
      this.saveSettings({ zoom: this.cameraZoom });
    }
  }

  setDiurnalMotion(enabled, persist = true) {
    this.enableDiurnalMotion = !!enabled;
    if (persist) {
      this.saveSettings({ enableDiurnalMotion: this.enableDiurnalMotion });
    }
  }

  setAxialTilt(enabled, persist = true) {
    this.enableAxialTilt = Boolean(enabled);
    if (this.tiltGroup) {
      this.tiltGroup.rotation.z = this.enableAxialTilt ? (this.axialTiltDeg * Math.PI) / 180 : 0.0;
      this.updateSunPosition();
    }
    if (persist) {
      this.saveSettings({ enableAxialTilt: this.enableAxialTilt });
    }
  }

  setSpinSpeed(speed, persist = true) {
    this.spinSpeed = parseFloat(speed);
    if (persist) {
      this.saveSettings({ spinSpeed: this.spinSpeed });
    }
  }

  setLightningFrequency(val, persist = true) {
    if (this.lightningManager) {
      this.lightningManager.frequency = parseFloat(val);
    }
    if (persist) {
      this.saveSettings({ lightningFrequency: parseFloat(val) });
    }
  }

  setLightningEnabled(val, persist = true) {
    if (this.lightningManager) {
      this.lightningManager.enabled = Boolean(val);
    }
    if (persist) {
      this.saveSettings({ lightningEnabled: Boolean(val) });
    }
  }

  setCloudOpacity(val, persist = true) {
    const v = parseFloat(val);
    if (this.cloudUniforms?.cloudOpacity) {
      this.cloudUniforms.cloudOpacity.value = v;
    }
    if (persist) {
      this.saveSettings({ cloudOpacity: v });
    }
  }

  setCloudShadow(val, persist = true) {
    const v = parseFloat(val);
    if (this.earthUniforms?.cloudShadowIntensity) {
      this.earthUniforms.cloudShadowIntensity.value = v;
    }
    if (persist) {
      this.saveSettings({ cloudShadowIntensity: v });
    }
  }

  setAtmosDensity(val, persist = true) {
    const v = parseFloat(val);
    if (this.atmosUniforms?.atmosphereDensity) {
      this.atmosUniforms.atmosphereDensity.value = v;
    }
    if (persist) {
      this.saveSettings({ atmosDensity: v });
    }
  }

  setNightLights(val, persist = true) {
    const v = parseFloat(val);
    if (this.earthUniforms?.nightLightsIntensity) {
      this.earthUniforms.nightLightsIntensity.value = v;
    }
    if (persist) {
      this.saveSettings({ nightLightsIntensity: v });
    }
  }

  setDayBrightness(val, persist = true) {
    const v = parseFloat(val);
    if (this.earthUniforms?.dayBrightness) {
      this.earthUniforms.dayBrightness.value = v;
    }
    if (persist) {
      this.saveSettings({ dayBrightness: v });
    }
  }

  setSunMode(mode, persist = true) {
    this.sunMode = mode;
    this.updateSunPosition();
    if (persist) {
      this.saveSettings({ sunMode: this.sunMode });
    }
  }

  setManualSunHour(hour, persist = true) {
    this.manualSunHour = parseFloat(hour);
    if (this.sunMode === 'manual') {
      this.updateSunPosition();
    }
    if (persist) {
      this.saveSettings({ manualSunHour: this.manualSunHour });
    }
  }

  setDiurnalMotion(enabled, persist = true) {
    this.enableDiurnalMotion = Boolean(enabled);
    if (persist) {
      this.saveSettings({ enableDiurnalMotion: this.enableDiurnalMotion });
    }
  }

  initEvents() {
    window.addEventListener('resize', () => {
      this.width = this.container.clientWidth || window.innerWidth;
      this.height = this.container.clientHeight || window.innerHeight;
      const aspect = this.width / this.height;
      this.camera.aspect = aspect;
      const baseDist = aspect < 1.0 ? 18.0 : 14.5;
      this.camera.position.z = baseDist / (this.cameraZoom || 1.0);
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.width, this.height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.0));
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.focusOnUserLocation(true);
      }
    });

    window.addEventListener('focus', () => {
      this.focusOnUserLocation(true);
    });
  }

  /**
   * Proactively focuses Earth view on the user's GPS coordinates
   * @param {boolean} smooth - Whether to ease smoothly or snap instantly
   */
  async focusOnUserLocation(smooth = true) {
    try {
      const pos = await GeolocationService.getCurrentPosition();
      this.syncLocation(pos.latitude, pos.longitude, pos.city, smooth ? 1.0 : 0.0);
    } catch (e) {
      console.warn('Could not focus on user location:', e);
    }
  }

  updateSunPosition() {
    let localSun;
    if (this.sunMode === 'realtime') {
      const subsolar = SolarCalculator.getSubsolarPoint(new Date());
      localSun = SolarCalculator.getSunVector(subsolar.latitude, subsolar.longitude);
    } else if (this.sunMode === 'manual') {
      localSun = SolarCalculator.getSimulatedSunVector(this.manualSunHour, 15.0);
    } else if (this.sunMode === 'orbit') {
      const time = this.clock.getElapsedTime() * 0.15;
      localSun = new THREE.Vector3(Math.cos(time), 0.25 * Math.sin(time * 0.5), Math.sin(time)).normalize();
    }

    this.localSunDirection.copy(localSun);

    // World sun vector for camera view atmosphere rim
    if (this.tiltGroup && this.earthGroup) {
      this.tiltGroup.updateMatrixWorld(true);
      this.earthGroup.updateMatrixWorld(true);
      const sunWorld = localSun.clone().applyMatrix4(this.earthGroup.matrixWorld).normalize();
      this.sunDirection.copy(sunWorld);
    }
  }

  async loadCloudPreset(presetId, persist = true) {
    try {
      this.currentCloudPreset = presetId;
      const texture = await this.cloudProcessor.loadPreset(presetId);
      this.setCloudTexture(texture);
      if (persist) {
        this.saveSettings({ cloudPreset: presetId });
      }
      return true;
    } catch (e) {
      console.error('Error loading cloud preset:', e);
      return false;
    }
  }

  async syncLiveClouds() {
    try {
      const texture = await this.cloudProcessor.fetchLiveSatelliteClouds(new Date());
      this.setCloudTexture(texture);
      return true;
    } catch (e) {
      console.error('Error fetching live clouds:', e);
      return false;
    }
  }

  setCloudTexture(texture) {
    if (!texture) return;
    this.cloudUniforms.cloudMap.value = texture;
    this.earthUniforms.cloudMap.value = texture;
  }

  syncLocation(lat, lon, cityName = '', glideDuration = 1.0) {
    this.currentLocation = { lat, lon, city: cityName };
    this.updateSunPosition();

    if (typeof this.onLocationChange === 'function') {
      this.onLocationChange(this.currentLocation);
    }

    const rot = GeolocationService.getRotationForLocation(lat, lon, this.axialTiltDeg);

    if (glideDuration <= 0) {
      this.earthGroup.rotation.y = rot.rotY;
      this.tiltGroup.rotation.x = rot.rotX;
      this.targetRotation = null;
      this.rotationTransitionProgress = 1.0;
    } else {
      this.targetRotation = rot;
      this.rotationTransitionProgress = 0.0;
      this.startRotationY = this.earthGroup.rotation.y;
      this.startRotationX = this.tiltGroup.rotation.x;
      this.transitionSpeed = 1.0 / glideDuration;
    }
  }

  handleWallpaperScrollOffset(xOffset) {
    this.targetWallpaperOffset = (xOffset - 0.5) * 0.45;
  }

  async syncLocationAndClouds() {
    const pos = await GeolocationService.getCurrentPosition(true);
    this.syncLocation(pos.latitude, pos.longitude, pos.city, 1.2);
    const cloudSuccess = await this.syncLiveClouds();

    return {
      location: pos,
      cloudSuccess,
      timestamp: new Date()
    };
  }

  animate() {
    this.animationFrameId = requestAnimationFrame(this.animate);

    const delta = this.clock.getDelta();
    const elapsedTime = this.clock.getElapsedTime();

    // Smooth home screen parallax offset (Reversed screen swipe rotation direction)
    if (Math.abs(this.wallpaperOffset - this.targetWallpaperOffset) > 0.0001) {
      this.wallpaperOffset = THREE.MathUtils.lerp(this.wallpaperOffset, this.targetWallpaperOffset, 0.12);
      const deltaOffset = this.wallpaperOffset - this.lastAppliedWallpaperOffset;
      this.earthGroup.rotation.y -= deltaOffset;
      this.cloudMesh.rotation.y -= deltaOffset * 0.06;
      this.lastAppliedWallpaperOffset = this.wallpaperOffset;
    }

    // Smooth unlock / focus glide
    if (this.targetRotation && this.rotationTransitionProgress < 1.0) {
      this.rotationTransitionProgress += delta * this.transitionSpeed;
      const t = Math.min(this.rotationTransitionProgress, 1.0);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      let diff = this.targetRotation.rotY - this.startRotationY;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;

      this.earthGroup.rotation.y = this.startRotationY + diff * ease;
      this.tiltGroup.rotation.x = THREE.MathUtils.lerp(this.startRotationX, this.targetRotation.rotX, ease);

      if (t >= 1.0) {
        this.targetRotation = null;
      }
    } else if (this.isSpinning && this.spinSpeed > 0) {
      const rotationStep = this.baseRotationSpeed * (this.spinSpeed * 150.0);
      this.earthGroup.rotation.y += rotationStep;
      this.cloudMesh.rotation.y += rotationStep * 0.06;
    }

    if (this.sunMode === 'realtime') {
      this.updateSunPosition();
    } else if (this.sunMode === 'orbit') {
      this.updateSunPosition();
    }

    // Diurnal Sun-Tracking Position Drift (Pixel Live Earth orbit path)
    if (this.enableDiurnalMotion) {
      let localSolarHour = 12.0;
      if (this.sunMode === 'realtime') {
        const now = new Date();
        localSolarHour = now.getHours() + now.getMinutes() / 60.0 + now.getSeconds() / 3600.0;
      } else if (this.sunMode === 'orbit') {
        const timeSec = this.clock.getElapsedTime();
        localSolarHour = (timeSec * 0.5) % 24.0;
      } else {
        localSolarHour = this.manualSunHour;
      }

      // 0 at solar noon (12:00 PM), PI at midnight (12:00 AM), -PI/2 at dawn (6:00 AM), +PI/2 at dusk (6:00 PM)
      const hourAngle = ((localSolarHour - 12.0) / 24.0) * (2.0 * Math.PI);
      
      // Vertical sweep: anchored around the adjusted -1.8 baseline (Noon at -0.3, Midnight at -3.3)
      const diurnalY = Math.cos(hourAngle) * 1.5 - 1.8;
      // Horizontal sweep: morning sunrise left (-1.8), evening sunset right (+1.8)
      const diurnalX = Math.sin(hourAngle) * 1.8;

      this.tiltGroup.position.y = diurnalY;
      this.tiltGroup.position.x = diurnalX + this.wallpaperOffset;
    } else {
      this.tiltGroup.position.y = -1.8;
      this.tiltGroup.position.x = this.wallpaperOffset;
    }

    // Update dynamic lightning simulation
    this.lightningManager.update(delta, elapsedTime);

    // Update uniforms
    this.earthUniforms.localSunDirection.value.copy(this.localSunDirection);
    this.earthUniforms.sunDirection.value.copy(this.sunDirection);

    this.cloudUniforms.localSunDirection.value.copy(this.localSunDirection);
    this.cloudUniforms.sunDirection.value.copy(this.sunDirection);

    this.atmosUniforms.sunDirection.value.copy(this.sunDirection);

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    if (this.renderer && this.renderer.domElement) {
      this.renderer.domElement.remove();
    }
  }
}
