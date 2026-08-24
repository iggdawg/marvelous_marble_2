/**
 * Deep Space Starfield Shader
 * Generates an astronomical starry background with realistic stars and subtle nebula dust.
 */

export const StarVertexShader = /* glsl */ `
  varying vec3 vWorldPosition;

  void main() {
    vWorldPosition = position;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

export const StarFragmentShader = /* glsl */ `
  varying vec3 vWorldPosition;

  // Hash functions for procedural stars
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 p = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(p + vec3(0,0,0)), hash(p + vec3(1,0,0)), f.x),
          mix(hash(p + vec3(0,1,0)), hash(p + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(p + vec3(0,0,1)), hash(p + vec3(1,0,1)), f.x),
          mix(hash(p + vec3(0,1,1)), hash(p + vec3(1,1,1)), f.x), f.y), f.z);
  }

  void main() {
    vec3 dir = normalize(vWorldPosition);

    // Multiscale star generation
    float starDensity = 0.0;
    
    // Tiny background stars
    vec3 p1 = dir * 280.0;
    float h1 = hash(floor(p1));
    if (h1 > 0.985) {
      vec3 fp = fract(p1) - 0.5;
      float d = length(fp);
      starDensity += smoothstep(0.35, 0.0, d) * (h1 - 0.985) * 60.0;
    }

    // Medium bright stars with slight color variance
    vec3 p2 = dir * 140.0;
    float h2 = hash(floor(p2));
    vec3 starColor = vec3(1.0);
    if (h2 > 0.993) {
      vec3 fp2 = fract(p2) - 0.5;
      float d2 = length(fp2);
      float brightness = smoothstep(0.4, 0.0, d2) * (h2 - 0.993) * 120.0;
      starDensity += brightness;
      // Slight temperature tint (blue, warm amber, white)
      float temp = hash(floor(p2) + 0.5);
      if (temp > 0.6) starColor = vec3(0.85, 0.92, 1.0); // Hot blue star
      else if (temp < 0.3) starColor = vec3(1.0, 0.88, 0.75); // Warm star
    }

    // Subtle Milky Way galactic dust glow
    float milkyWay = pow(max(1.0 - abs(dir.y * 0.9 + dir.x * 0.3), 0.0), 4.0);
    float dustNoise = noise(dir * 8.0) * 0.5 + noise(dir * 16.0) * 0.25;
    vec3 nebulaColor = vec3(0.04, 0.06, 0.09) * milkyWay * (0.6 + 0.4 * dustNoise);

    vec3 finalColor = nebulaColor + starColor * starDensity;

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;
