/**
 * Lightning Simulation Engine
 * Generates delicate, micro-scale global thunderstorm lightning flashes.
 */

import * as THREE from '../../vendor/three.module.js';

export const MAX_LIGHTNING_STRIKES = 8;

export class LightningManager {
  constructor(earthRadius = 5.0) {
    this.earthRadius = earthRadius;
    this.enabled = true;
    this.frequency = 1.0;
    this.activeStrikes = [];

    // Global thunderstorm activity hotspot clusters
    this.hotspots = [
      { lat: 1.0, lon: 24.0, name: 'Congo Basin (Global Max)', weight: 3.5 },
      { lat: 9.5, lon: -71.6, name: 'Lake Maracaibo, Venezuela', weight: 3.0 },
      { lat: -5.0, lon: -60.0, name: 'Amazon Basin', weight: 2.5 },
      { lat: 28.0, lon: -82.0, name: 'Florida & Gulf Coast', weight: 2.0 },
      { lat: -2.0, lon: 115.0, name: 'Indonesia & Maritime Continent', weight: 2.8 },
      { lat: 25.0, lon: 90.0, name: 'Bay of Bengal / Brahmaputra', weight: 2.2 },
      { lat: 35.0, lon: -97.0, name: 'US Great Plains / Tornado Alley', weight: 2.0 },
      { lat: -25.0, lon: -55.0, name: 'Parana Basin, South America', weight: 2.0 },
      { lat: 12.0, lon: 10.0, name: 'Sahel Convective Belt', weight: 1.8 },
      { lat: 15.0, lon: 120.0, name: 'Western Pacific Typhoon Belt', weight: 2.0 }
    ];

    // Uniform buffer for shaders: 8 * vec4 (x, y, z, intensity)
    this.uniformArray = [];
    for (let i = 0; i < MAX_LIGHTNING_STRIKES; i++) {
      this.uniformArray.push(new THREE.Vector4(0, 0, 0, 0));
    }

    this.nextSpawnTime = 0;
  }

  spawnStrike(now) {
    const totalWeight = this.hotspots.reduce((acc, h) => acc + h.weight, 0);
    let rand = Math.random() * totalWeight;
    let selected = this.hotspots[0];

    for (const spot of this.hotspots) {
      if (rand < spot.weight) {
        selected = spot;
        break;
      }
      rand -= spot.weight;
    }

    const lat = selected.lat + (Math.random() - 0.5) * 12.0;
    const lon = selected.lon + (Math.random() - 0.5) * 12.0;

    const latRad = (lat * Math.PI) / 180;
    const lonRad = (lon * Math.PI) / 180;

    const x = this.earthRadius * Math.cos(latRad) * Math.cos(lonRad);
    const y = this.earthRadius * Math.sin(latRad);
    const z = -this.earthRadius * Math.cos(latRad) * Math.sin(lonRad);

    // Pinpoint strike: doubled size (0.080 to 0.150)
    const duration = 0.12 + Math.random() * 0.08;
    const pulses = 2 + Math.floor(Math.random() * 3);
    const radius = 0.080 + Math.random() * 0.070;

    this.activeStrikes.push({
      position: new THREE.Vector3(x, y, z),
      startTime: now,
      duration,
      pulses,
      radius,
      maxIntensity: 1.0 + Math.random() * 0.4
    });
  }

  update(delta, elapsedTime) {
    if (!this.enabled) {
      for (let i = 0; i < MAX_LIGHTNING_STRIKES; i++) {
        this.uniformArray[i].set(0, 0, 0, 0);
      }
      return this.uniformArray;
    }

    if (elapsedTime >= this.nextSpawnTime) {
      this.spawnStrike(elapsedTime);

      const baseInterval = (0.28 + Math.random() * 0.50) / Math.max(this.frequency, 0.1);
      this.nextSpawnTime = elapsedTime + baseInterval;

      if (Math.random() < 0.45) {
        setTimeout(() => {
          if (this.enabled) this.spawnStrike(elapsedTime + 0.06);
        }, 60);
      }
    }

    const survivingStrikes = [];
    for (const strike of this.activeStrikes) {
      const age = elapsedTime - strike.startTime;
      if (age < strike.duration) {
        survivingStrikes.push(strike);
      }
    }
    this.activeStrikes = survivingStrikes;

    for (let i = 0; i < MAX_LIGHTNING_STRIKES; i++) {
      if (i < this.activeStrikes.length) {
        const strike = this.activeStrikes[i];
        const age = elapsedTime - strike.startTime;
        const progress = Math.min(age / strike.duration, 1.0);

        const pulseCycle = progress * strike.pulses * Math.PI * 2.0;
        const flicker = Math.pow(Math.max(0, Math.sin(pulseCycle)), 2.0);
        const envelope = Math.exp(-progress * 4.0);
        const currentIntensity = strike.maxIntensity * flicker * envelope;

        this.uniformArray[i].set(
          strike.position.x,
          strike.position.y,
          strike.position.z,
          currentIntensity * strike.radius
        );
      } else {
        this.uniformArray[i].set(0, 0, 0, 0);
      }
    }

    return this.uniformArray;
  }
}
