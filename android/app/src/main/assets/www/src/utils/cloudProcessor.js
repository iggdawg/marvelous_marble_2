/**
 * Cloud Image Post-Processor & Live Satellite Fetcher
 * Calibrated specifically against the Google Pixel Marvelous Marble live wallpaper.
 * Applies non-linear luminance-to-alpha curves, orbital swath gap inpainting, edge softening, and atmospheric tinting.
 */

import * as THREE from '../../vendor/three.module.js';

export const CLOUD_PRESETS = [
  {
    id: 'nasa-seamless-hd',
    name: 'NASA Seamless Global Cloud Mosaic',
    description: 'Pristine, 100% gap-free global composite with sweeping storm fronts and cyclones',
    url: './assets/textures/clouds_seamless_4k.jpg'
  },
  {
    id: 'pixel-original',
    name: 'Pixel Original (2017 Live Earth)',
    description: 'Iconic Pacific tropical storm vortex with sweeping Atlantic frontal bands',
    url: './assets/textures/clouds_reference_1.jpg'
  },
  {
    id: 'cyclone-storm',
    name: 'Typhoon & Tropical Cyclones',
    description: 'High-density spiral storm system and turbulent Southern Ocean circumpolar currents',
    url: './assets/textures/clouds_reference_cyclone.jpg'
  },
  {
    id: 'procedural-dynamic',
    name: 'Procedural Atmospheric Simulation (4K)',
    description: 'Seamless continuous multi-octave Perlin-Curl cloud patterns with fluid convection vortices',
    url: null
  }
];

export class CloudProcessor {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.texture = null;
    this.lastProcessedDate = null;
  }

  /**
   * Post-processes an image element or canvas into a Marvelous Marble cloud texture
   * with automated orbital swath gap inpainting.
   * @param {HTMLImageElement|HTMLCanvasElement} sourceImage
   * @param {object} options
   * @returns {THREE.CanvasTexture}
   */
  processImage(sourceImage, options = {}) {
    const {
      contrast = 1.25,
      gamma = 1.15,
      maxAlpha = 0.92,
      minAlphaCutoff = 0.04,
      softness = 1.0,
      tintColor = { r: 248, g: 252, b: 255 },
      tintStrength = 0.12
    } = options;

    const width = Math.min(sourceImage.width || 4096, 4096);
    const height = Math.min(sourceImage.height || 2048, 2048);

    this.canvas.width = width;
    this.canvas.height = height;

    // Draw base image
    this.ctx.clearRect(0, 0, width, height);
    this.ctx.drawImage(sourceImage, 0, 0, width, height);

    const imgData = this.ctx.getImageData(0, 0, width, height);
    const data = imgData.data;

    // Pass 1: Detect and inpaint raw satellite orbital swath gaps (black slits)
    // If a pixel is pitch black (raw swath gap in satellite telemetry), interpolate from adjacent valid swaths
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];

        // Detect black orbital swath slit
        if (r === 0 && g === 0 && b === 0) {
          // Search left and right for nearest valid pixels within gap radius
          let leftIdx = -1;
          for (let step = 1; step <= 35; step++) {
            const lx = (x - step + width) % width;
            const li = (y * width + lx) * 4;
            if (data[li] > 0 || data[li + 1] > 0 || data[li + 2] > 0) {
              leftIdx = li;
              break;
            }
          }

          let rightIdx = -1;
          for (let step = 1; step <= 35; step++) {
            const rx = (x + step) % width;
            const ri = (y * width + rx) * 4;
            if (data[ri] > 0 || data[ri + 1] > 0 || data[ri + 2] > 0) {
              rightIdx = ri;
              break;
            }
          }

          if (leftIdx !== -1 && rightIdx !== -1) {
            data[idx] = Math.round((data[leftIdx] + data[rightIdx]) * 0.5);
            data[idx + 1] = Math.round((data[leftIdx + 1] + data[rightIdx + 1]) * 0.5);
            data[idx + 2] = Math.round((data[leftIdx + 2] + data[rightIdx + 2]) * 0.5);
          } else if (leftIdx !== -1) {
            data[idx] = data[leftIdx];
            data[idx + 1] = data[leftIdx + 1];
            data[idx + 2] = data[leftIdx + 2];
          }
        }
      }
    }

    // Pass 2: Calibrate S-curve contrast, transparency, and atmospheric tint
    const totalPixels = width * height;
    for (let i = 0; i < totalPixels * 4; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];

      let lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0;

      if (a < 255) {
        lum = lum * (a / 255.0);
      }

      if (lum < minAlphaCutoff) {
        data[i + 3] = 0;
        continue;
      }

      let normLum = (lum - minAlphaCutoff) / (1.0 - minAlphaCutoff);
      normLum = Math.pow(normLum, gamma);

      let contrastVal = Math.pow(normLum, contrast) / (Math.pow(normLum, contrast) + Math.pow(1.0 - normLum, contrast));
      let alphaVal = Math.min(contrastVal * maxAlpha, 1.0);
      let brightness = Math.min(255, 180 + normLum * 75);

      let finalR = brightness * (1.0 - tintStrength) + tintColor.r * tintStrength;
      let finalG = brightness * (1.0 - tintStrength) + tintColor.g * tintStrength;
      let finalB = brightness * (1.0 - tintStrength) + tintColor.b * tintStrength;

      data[i] = Math.round(finalR);
      data[i + 1] = Math.round(finalG);
      data[i + 2] = Math.round(finalB);
      data[i + 3] = Math.round(alphaVal * 255);
    }

    this.ctx.putImageData(imgData, 0, 0);

    if (!this.texture) {
      this.texture = new THREE.CanvasTexture(this.canvas);
      this.texture.wrapS = THREE.RepeatWrapping;
      this.texture.wrapT = THREE.ClampToEdgeWrapping;
      this.texture.minFilter = THREE.LinearMipmapLinearFilter;
      this.texture.magFilter = THREE.LinearFilter;
      this.texture.generateMipmaps = true;
    } else {
      this.texture.needsUpdate = true;
    }

    this.lastProcessedDate = new Date();
    return this.texture;
  }

  /**
   * Generates a 4K procedural storm cloud system on canvas
   * @returns {THREE.CanvasTexture}
   */
  generateProceduralClouds() {
    const width = 4096;
    const height = 2048;
    this.canvas.width = width;
    this.canvas.height = height;

    const imgData = this.ctx.createImageData(width, height);
    const data = imgData.data;

    const seed = Math.PI * 137.5;
    const hash2 = (x, y) => {
      const sin = Math.sin(x * 12.9898 + y * 78.233 + seed) * 43758.5453;
      return sin - Math.floor(sin);
    };

    const noise2D = (x, y) => {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const fx = x - ix;
      const fy = y - iy;
      const ux = fx * fx * (3.0 - 2.0 * fx);
      const uy = fy * fy * (3.0 - 2.0 * fy);

      const a = hash2(ix, iy);
      const b = hash2(ix + 1, iy);
      const c = hash2(ix, iy + 1);
      const d = hash2(ix + 1, iy + 1);

      return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    };

    const fbm = (x, y) => {
      let val = 0.0;
      let amp = 0.55;
      let freq = 1.0;
      for (let i = 0; i < 6; i++) {
        val += amp * noise2D(x * freq, y * freq);
        freq *= 2.1;
        amp *= 0.48;
      }
      return val;
    };

    for (let y = 0; y < height; y++) {
      const v = y / height;
      const lat = (v - 0.5) * Math.PI;
      const hadleyFactor = Math.cos(lat * 3.0) * 0.35 + Math.sin(Math.abs(lat) * 2.0) * 0.45;

      for (let x = 0; x < width; x++) {
        const u = x / width;
        const nx = u * 8.0;
        const ny = v * 4.0;

        const cycx1 = (u - 0.3) * 8.0;
        const cycy1 = (v - 0.38) * 8.0;
        const dist1 = Math.sqrt(cycx1 * cycx1 + cycy1 * cycy1);
        const angle1 = Math.atan2(cycy1, cycx1) + dist1 * 2.2;
        const cyclone1 = Math.exp(-dist1 * 1.8) * Math.cos(angle1 * 3.0);

        const cycx2 = (u - 0.72) * 8.0;
        const cycy2 = (v - 0.62) * 8.0;
        const dist2 = Math.sqrt(cycx2 * cycx2 + cycy2 * cycy2);
        const angle2 = Math.atan2(cycy2, cycx2) - dist2 * 2.5;
        const cyclone2 = Math.exp(-dist2 * 1.6) * Math.cos(angle2 * 2.5);

        let n = fbm(nx, ny) + hadleyFactor * 0.3 + cyclone1 * 0.5 + cyclone2 * 0.45;
        
        let cloudDensity = Math.max(0, (n - 0.42) / 0.58);
        cloudDensity = Math.pow(cloudDensity, 1.4);

        const idx = (y * width + x) * 4;
        const bright = 235 + Math.round(cloudDensity * 20);
        data[idx] = bright;
        data[idx + 1] = Math.min(255, bright + 2);
        data[idx + 2] = Math.min(255, bright + 6);
        data[idx + 3] = Math.round(Math.min(1.0, cloudDensity * 1.1) * 255);
      }
    }

    this.ctx.putImageData(imgData, 0, 0);

    if (!this.texture) {
      this.texture = new THREE.CanvasTexture(this.canvas);
      this.texture.wrapS = THREE.RepeatWrapping;
      this.texture.wrapT = THREE.ClampToEdgeWrapping;
      this.texture.minFilter = THREE.LinearMipmapLinearFilter;
      this.texture.magFilter = THREE.LinearFilter;
      this.texture.generateMipmaps = true;
    } else {
      this.texture.needsUpdate = true;
    }

    this.lastProcessedDate = new Date();
    return this.texture;
  }

  /**
   * Fetches seamless satellite cloud composite from NASA GIBS VIIRS
   * @param {Date} date
   * @returns {Promise<THREE.CanvasTexture>}
   */
  async fetchLiveSatelliteClouds(date = new Date()) {
    const pad = (n) => String(n).padStart(2, '0');
    const targetDate = new Date(date.getTime() - 24 * 3600 * 1000);
    const dateStr = `${targetDate.getUTCFullYear()}-${pad(targetDate.getUTCMonth() + 1)}-${pad(targetDate.getUTCDate())}`;

    // VIIRS SNPP Corrected Reflectance True Color (wide swath overlap for seamless mosaic)
    const gibsUrl = `https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&LAYERS=VIIRS_SNPP_CorrectedReflectance_TrueColor&STYLES=&FORMAT=image/jpeg&TRANSPARENT=FALSE&VERSION=1.3.0&WIDTH=4096&HEIGHT=2048&CRS=EPSG:4326&BBOX=-90,-180,90,180&TIME=${dateStr}`;

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      
      const timeout = setTimeout(() => {
        img.src = '';
        console.warn('Live NASA GIBS cloud fetch timed out, using seamless preset');
        resolve(this.loadPreset('nasa-seamless-hd'));
      }, 10000);

      img.onload = () => {
        clearTimeout(timeout);
        const texture = this.processImage(img, {
          contrast: 1.35,
          gamma: 1.2,
          minAlphaCutoff: 0.18,
          maxAlpha: 0.90
        });
        resolve(texture);
      };

      img.onerror = () => {
        clearTimeout(timeout);
        console.warn('NASA GIBS fetch error, falling back to seamless preset');
        resolve(this.loadPreset('nasa-seamless-hd'));
      };

      img.src = gibsUrl;
    });
  }

  /**
   * Loads and processes a curated cloud preset
   * @param {string} presetId
   * @returns {Promise<THREE.CanvasTexture>}
   */
  async loadPreset(presetId = 'nasa-seamless-hd') {
    const preset = CLOUD_PRESETS.find(p => p.id === presetId) || CLOUD_PRESETS[0];

    if (!preset.url) {
      return this.generateProceduralClouds();
    }

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'Anonymous';

      img.onload = () => {
        const texture = this.processImage(img, {
          contrast: 1.25,
          gamma: 1.15,
          minAlphaCutoff: 0.05,
          maxAlpha: 0.92
        });
        resolve(texture);
      };

      img.onerror = (e) => {
        console.warn(`Failed to load preset ${presetId}, generating procedural clouds`, e);
        resolve(this.generateProceduralClouds());
      };

      img.src = preset.url;
    });
  }
}
