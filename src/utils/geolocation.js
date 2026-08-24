/**
 * Geolocation & Coordinate Orientation Helper
 */

export const POPULAR_LOCATIONS = [
  { name: 'My Location', lat: null, lon: null, isCurrent: true },
  { name: 'Boston, MA', lat: 42.3601, lon: -71.0589 },
  { name: 'New York City, NY', lat: 40.7128, lon: -74.0060 },
  { name: 'San Francisco, CA', lat: 37.7749, lon: -122.4194 },
  { name: 'Chicago, IL', lat: 41.8781, lon: -87.6298 },
  { name: 'London, UK', lat: 51.5074, lon: -0.1278 },
  { name: 'Paris, France', lat: 48.8566, lon: 2.3522 },
  { name: 'Tokyo, Japan', lat: 35.6762, lon: 139.6503 },
  { name: 'Sydney, Australia', lat: -33.8688, lon: 151.2093 },
  { name: 'Cairo, Egypt', lat: 30.0444, lon: 31.2357 },
  { name: 'Rio de Janeiro, Brazil', lat: -22.9068, lon: -43.1729 },
  { name: 'Honolulu, Hawaii', lat: 21.3069, lon: -157.8583 },
  { name: 'Reykjavik, Iceland', lat: 64.1466, lon: -21.9426 }
];

export class GeolocationService {
  static cachedPosition = null;

  /**
   * Attempts to get the user's current GPS/browser position with high accuracy
   * @returns {Promise<{latitude: number, longitude: number, city: string}>}
   */
  static async getCurrentPosition(forceRefresh = false) {
    if (!forceRefresh && this.cachedPosition) {
      return this.cachedPosition;
    }

    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        const fallback = this.getFallbackByTimezone();
        this.cachedPosition = fallback;
        resolve(fallback);
        return;
      }

      const options = {
        enableHighAccuracy: true,
        timeout: 6000,
        maximumAge: 30000
      };

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const res = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            city: 'Your GPS Location'
          };
          this.cachedPosition = res;
          resolve(res);
        },
        (err) => {
          console.warn('GPS location fallback:', err.message);
          const fallback = this.getFallbackByTimezone();
          this.cachedPosition = fallback;
          resolve(fallback);
        },
        options
      );
    });
  }

  /**
   * Approximates location based on browser Intl timezone if GPS is unavailable
   */
  static getFallbackByTimezone() {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    
    const tzMap = {
      'America/New_York': { latitude: 42.3601, longitude: -71.0589, city: 'Boston / US East' },
      'America/Los_Angeles': { latitude: 34.0522, longitude: -118.2437, city: 'Los Angeles' },
      'America/Chicago': { latitude: 41.8781, longitude: -87.6298, city: 'Chicago' },
      'America/Denver': { latitude: 39.7392, longitude: -104.9903, city: 'Denver' },
      'America/Phoenix': { latitude: 33.4484, longitude: -112.0740, city: 'Phoenix' },
      'America/Toronto': { latitude: 43.6532, longitude: -79.3832, city: 'Toronto' },
      'Europe/London': { latitude: 51.5074, longitude: -0.1278, city: 'London' },
      'Europe/Paris': { latitude: 48.8566, longitude: 2.3522, city: 'Paris' },
      'Europe/Berlin': { latitude: 52.5200, longitude: 13.4050, city: 'Berlin' },
      'Europe/Rome': { latitude: 41.9028, longitude: 12.4964, city: 'Rome' },
      'Europe/Madrid': { latitude: 40.4168, longitude: -3.7038, city: 'Madrid' },
      'Asia/Tokyo': { latitude: 35.6762, longitude: 139.6503, city: 'Tokyo' },
      'Asia/Shanghai': { latitude: 31.2304, longitude: 121.4737, city: 'Shanghai' },
      'Asia/Singapore': { latitude: 1.3521, longitude: 103.8198, city: 'Singapore' },
      'Asia/Kolkata': { latitude: 28.6139, longitude: 77.2090, city: 'New Delhi' },
      'Australia/Sydney': { latitude: -33.8688, longitude: 151.2093, city: 'Sydney' }
    };

    if (tzMap[tz]) {
      return tzMap[tz];
    }

    const offsetHours = -new Date().getTimezoneOffset() / 60;
    const approxLon = offsetHours * 15;
    return {
      latitude: 40.0,
      longitude: approxLon,
      city: 'Local Region'
    };
  }

  /**
   * Converts target latitude and longitude to Earth target rotation Euler angles
   * Centers the given latitude and longitude directly towards the viewer (+Z camera).
   * @param {number} lat - Latitude in degrees
   * @param {number} lon - Longitude in degrees
   * @param {number} axialTiltDeg - Axial tilt in degrees
   * @returns {{rotX: number, rotY: number, rotZ: number}}
   */
  static getRotationForLocation(lat, lon, axialTiltDeg = 23.44) {
    const latRad = (lat * Math.PI) / 180;
    const lonRad = (lon * Math.PI) / 180;
    const tiltRad = (axialTiltDeg * Math.PI) / 180;

    // Longitude positioning: brings target meridian to face +Z
    const targetRotY = -lonRad - Math.PI / 2;

    // Latitude positioning: tilts Earth so target latitude is at central eye level
    const targetRotX = latRad;

    return {
      rotX: targetRotX,
      rotY: targetRotY,
      rotZ: tiltRad
    };
  }
}
