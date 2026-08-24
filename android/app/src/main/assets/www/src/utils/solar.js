/**
 * Solar Position & Ephemeris Calculator
 * Computes exact solar declination and subsolar coordinates from UTC date/time.
 */

import * as THREE from '../../vendor/three.module.js';

export class SolarCalculator {
  /**
   * Calculates the subsolar latitude & longitude for a given UTC Date.
   * @param {Date} date - UTC timestamp
   * @returns {{latitude: number, longitude: number, declination: number, gha: number}}
   */
  static getSubsolarPoint(date = new Date()) {
    const now = date.getTime();
    
    // Julian Day Calculation
    const jd = (now / 86400000) + 2440587.5;
    const n = jd - 2451545.0; // Days since J2000.0

    // Mean solar longitude (degrees)
    let L = 280.460 + 0.9856474 * n;
    L = ((L % 360) + 360) % 360;

    // Mean anomaly of the Sun (degrees)
    let g = 357.528 + 0.9856003 * n;
    g = ((g % 360) + 360) % 360;
    const gRad = (g * Math.PI) / 180;

    // Ecliptic longitude of the Sun (degrees)
    let lambda = L + 1.915 * Math.sin(gRad) + 0.020 * Math.sin(2 * gRad);
    lambda = ((lambda % 360) + 360) % 360;
    const lambdaRad = (lambda * Math.PI) / 180;

    // Obliquity of the Ecliptic (degrees)
    const epsilon = 23.439 - 0.0000004 * n;
    const epsilonRad = (epsilon * Math.PI) / 180;

    // Solar Declination (latitude where sun is directly overhead)
    const sinDelta = Math.sin(epsilonRad) * Math.sin(lambdaRad);
    const deltaRad = Math.asin(sinDelta);
    const declination = (deltaRad * 180) / Math.PI;

    // Equation of Time (minutes)
    const y = Math.tan(epsilonRad / 2) ** 2;
    const eqTime = 4 * (y * Math.sin(2 * lambdaRad) - 2 * 0.0167 * Math.sin(gRad) + 4 * 0.0167 * y * Math.sin(gRad) * Math.cos(2 * lambdaRad) - 0.5 * (y ** 2) * Math.sin(4 * lambdaRad) - 1.25 * (0.0167 ** 2) * Math.sin(2 * gRad)) * (180 / Math.PI);

    // Greenwich Mean Time in hours
    const hours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;

    // Greenwich Hour Angle (Longitude where sun is at zenith)
    let subsolarLon = -(hours - 12 + eqTime / 60) * 15;
    while (subsolarLon > 180) subsolarLon -= 360;
    while (subsolarLon < -180) subsolarLon += 360;

    return {
      latitude: declination,
      longitude: subsolarLon,
      declination,
      gha: subsolarLon
    };
  }

  /**
   * Converts subsolar latitude/longitude into a 3D unit vector matching Three.js SphereGeometry.
   * In Three.js SphereGeometry:
   * x = cos(lat) * cos(lon)
   * y = sin(lat)
   * z = -cos(lat) * sin(lon)
   * @param {number} lat - Latitude in degrees
   * @param {number} lon - Longitude in degrees
   * @returns {THREE.Vector3} Normalized sun direction vector
   */
  static getSunVector(lat, lon) {
    const latRad = (lat * Math.PI) / 180;
    const lonRad = (lon * Math.PI) / 180;

    const x = Math.cos(latRad) * Math.cos(lonRad);
    const y = Math.sin(latRad);
    const z = -Math.cos(latRad) * Math.sin(lonRad);

    return new THREE.Vector3(x, y, z).normalize();
  }

  /**
   * Converts a given local time hour (0..24) and latitude into a sun vector
   * @param {number} hourOfDay - Floating point hour 0..24
   * @param {number} latitude - Target latitude for seasonal declination
   */
  static getSimulatedSunVector(hourOfDay, latitude = 15) {
    const lon = -((hourOfDay - 12) / 24) * 360;
    return this.getSunVector(latitude, lon);
  }
}
