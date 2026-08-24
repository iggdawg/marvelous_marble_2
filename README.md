# 🌍 Marvelous Marble 2 (Pixel Live Earth)

[![License: GPL-3.0](https://img.shields.io/badge/License-GPL%203.0-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Web%20%7C%20Android%20Live%20Wallpaper-34A853.svg)](https://github.com)
[![Three.js](https://img.shields.io/badge/WebGL-Three.js-black.svg)](https://threejs.org/)

An authentic, modern recreation of the iconic **Google Pixel "Marvelous Marble" Live Wallpaper**. Built with WebGL, custom GLSL shaders, astronomical solar ephemeris calculations, live NASA satellite cloud processing, and native Android `WallpaperService` support with home screen parallax scrolling.

---

## ✨ Features

### 🌐 True 3D Spherical Earth & Color Science
- **Pixel Color Grading**: Authentic oceanic sapphire blues, vibrant continental biomes, and warm desert ochres matching Google's original live wallpaper aesthetics.
- **Dynamic Day / Night Terminator**: Smooth astronomical day/night boundary with golden hour twilight scatter and vibrant night city illumination on continental landmasses.
- **Rayleigh Atmospheric Scattering**: Multi-layered glowing atmospheric limb with forward solar glare and sunset reddening along the terminator rendered in true world space.

### ☁️ Satellite Weather & Cloud Simulation
- **Permanent Cloud-and-Shadow 1:1 Synchronization**: 3D cloud spheres and ground shadow projections are permanently locked in 1:1 spatial registration, preventing spatial drift or ghost shadows over long wallpaper runtimes.
- **Live NASA GIBS Integration**: Fetches high-resolution global composite imagery from NASA GIBS (VIIRS Corrected Reflectance).
- **Orbital Swath Gap Inpainting**: Automatic detection and interpolation of satellite telemetry scan gaps (black slits) to produce seamless global cloud maps.
- **Dynamic Cloud Shadows**: Realistic directional soft shadows cast by cloud layers onto land and ocean surfaces calculated from the local subsolar vector.
- **Multiple Cloud Presets**:
  - *NASA Seamless Global Cloud Mosaic (4K)*
  - *Pixel Original (2017 Live Earth)*
  - *Typhoon & Tropical Cyclones*
  - *Procedural Atmospheric Simulation (FBM + Hadley convection vortices)*

### ⚡ Global Thunderstorm & Lightning Simulation
- **Geographic Storm Hotspots**: Stochastic lightning spawning weighted across real-world convective centers (Congo Basin, Lake Maracaibo, Amazon Basin, Tornado Alley, Maritime Continent).
- **Multi-Pulse Flashes**: Realistic micro-scale ground and intra-cloud illumination pulses with high-contrast night-side visibility and smooth exponential decay.

### ☀️ Real-Time Solar Mechanics & Orbital Motion
- **Time-of-Day Orbital Motion (With Toggle)**:
  - When enabled, Earth shifts along a 24-hour diurnal arc: rising higher at solar noon ($Y \approx -0.3$), gliding to the sides at dawn/dusk ($X \approx \pm 1.8$), and resting in the lower third at midnight ($Y \approx -3.3$) to open up starry deep space across the top of your screen.
  - When disabled, Earth locks to a balanced mid-lower baseline ($Y = -1.8$) with interactive home screen swipe parallax.
- **23.4° Axial Tilt (With Toggle)**: Easily toggle between true astronomical obliquity ($23.44^\circ$) and upright orientation ($0.0^\circ$).
- **Solar Scrubber / Time Machine**: Scrub through any hour of the day (00:00–24:00) to observe sunrise, noon, and sunset at any location.

### 🔍 Camera Framing & Zoom Range (`0.25x` to `2.0x`)
- **Unconstrained Camera Zoom**:
  - **`0.25x` (Deep Cosmos)**: Ultra-wide deep space view framing Earth as a delicate blue marble in the cosmos.
  - **`0.5x` (Deep Space)**: Wide cosmic planetary perspective.
  - **`0.75x` (Wide Planetary)**: Panoramic view balancing the globe and atmospheric rim.
  - **`1.0x` (Pixel Fit)**: Default authentic Pixel live wallpaper framing (~45–50% screen width).
  - **`1.4x` (Medium)**: Prominent view highlighting global storm fronts.
  - **`1.8x` (Continental Close)**: Detailed close-up view of regional topography and coastlines.

### 📱 Android Live Wallpaper Integration
- **Native WallpaperService**: Hardware-accelerated presentation layer (`MarvelousMarbleWallpaperService.kt`).
- **Home Screen Swipe Parallax**: Smooth interactive Earth rotation responding to page swipes across home screen pages.
- **Shared Settings Sync**: Instant background synchronization between the companion configurator app and the live wallpaper via `SharedPreferences`.
- **Material 3 / Pixel Theming**: Full support for Material 3 Adaptive Icons, Android 13+ Monochrome Themed Icons, and Android Core Splash Screen API.
- **Prebuilt APK**: Ready-to-install standalone APK (`MarvelousMarble.apk`).

---

## 🏗️ Architecture & Project Structure

```
marvelous_marble_2/
├── index.html                  # Main WebGL / PWA entry point
├── style.css                   # Material You / Glassmorphism UI stylesheet
├── manifest.json               # Progressive Web App manifest
├── server.py                   # Lightweight local Python HTTP server
├── MarvelousMarble.apk         # Prebuilt Android Live Wallpaper package
├── src/
│   ├── app.js                  # Application entry point & wallpaper event broker
│   ├── engine/
│   │   └── EarthEngine.js      # Three.js scene, rendering pipeline, animation loop
│   ├── shaders/
│   │   ├── earthShaders.js     # GLSL vertex & fragment shaders for Earth surface
│   │   ├── atmosphereShader.js # GLSL Rayleigh scattering & atmospheric limb halo
│   │   ├── cloudShaders.js     # GLSL cloud layer lighting & transparency
│   │   └── starShader.js       # Background deep-space starfield shader
│   ├── ui/
│   │   ├── ControlPanel.js     # Interactive UI controls and settings management
│   │   └── PixelFrame.js       # Interactive Pixel device mockup overlay
│   └── utils/
│       ├── cloudProcessor.js   # Image inpainting, contrast curves, & procedural clouds
│       ├── geolocation.js      # Browser GPS geolocation & city coordinate registry
│       ├── lightning.js        # Global thunderstorm simulator & shader uniform feeder
│       └── solar.js            # Astronomical solar ephemeris & subsolar vector math
├── assets/
│   ├── icons/                  # PWA and app launcher icons
│   └── textures/               # 4K/5.4K Earth day, night, specular, normal, and cloud maps
├── android/                    # Android Studio project with WallpaperService
└── vendor/                     # Bundled Three.js and OrbitControls modules
```

---

## 🚀 Getting Started

### Option 1: Run Locally in the Browser

You can serve the project using the included Python server:

```bash
python server.py
```

Then open your browser at **`http://localhost:8000`**.

### Option 2: Install as Android Live Wallpaper

1. Transfer `MarvelousMarble.apk` to your Android device or build directly from `android/`:
   ```bash
   adb install MarvelousMarble.apk
   ```
2. Open the **Marvelous Marble** app from your app drawer.
3. Configure your desired cloud preset, zoom level, axial tilt, or location.
4. Tap **"Set as Live Wallpaper"** and apply to Home screen or Home & Lock screen.

---

## 🎮 Interactive Controls

| Action | Control |
| :--- | :--- |
| **Rotate Globe** | Click & drag (Web) / Touch drag / Home screen swipe (Live Wallpaper) |
| **Zoom In / Out** | Slider (0.25x – 2.0x) / Quick preset chips / Scroll wheel |
| **Center on GPS** | Tap **"Location & Cloud Sync"** in the control panel |
| **Toggle Axial Tilt** | Toggle **"23.4° Axial Tilt"** in the camera section |
| **Toggle Orbital Motion** | Toggle **"Time-of-Day Orbital Motion"** in the lighting section |
| **Toggle Pixel Frame** | Tap **"Pixel View"** in the top bar |
| **Immersive Mode** | Tap **"Full Wallpaper"** to hide the UI |
| **Time Scrubbing** | Toggle Solar Mode to *Manual* and slide 0h–24h |

---

## 📄 License

This project is open source and available under the terms of the [GNU General Public License v3.0](LICENSE).
