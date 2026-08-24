/**
 * Atmosphere Rayleigh Scattering Shader
 * Generates the glowing atmospheric limb and blue Rayleigh halo
 * characteristic of the Google Pixel Marvelous Marble wallpaper.
 */

export const AtmosphereVertexShader = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const AtmosphereFragmentShader = /* glsl */ `
  uniform vec3 sunDirection;
  uniform vec3 atmosphereColor;
  uniform vec3 sunsetColor;
  uniform float atmosphereDensity;
  uniform float atmosphereGlowPower;
  uniform float sunIntensity;

  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec3 worldNormal = normalize(vWorldNormal);
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    vec3 sunDir = normalize(sunDirection);

    // Fresnel limb rim calculation for FrontSide sphere
    float fresnel = 1.0 - max(dot(viewDir, worldNormal), 0.0);
    float rim = pow(fresnel, atmosphereGlowPower);

    // Sun illumination alignment on atmosphere
    float sunAlignment = dot(worldNormal, sunDir);
    float sunLit = smoothstep(-0.25, 0.45, sunAlignment);

    // Forward scattering glare when looking near sun horizon
    float forwardScatter = pow(max(dot(viewDir, sunDir), 0.0), 4.0) * 0.35;

    // Sunset / twilight reddening along the limb terminator
    float sunsetFactor = exp(-pow((sunAlignment - 0.05) / 0.18, 2.0));
    vec3 scatterColor = mix(atmosphereColor, sunsetColor, sunsetFactor * 0.7);

    // Combine intensity
    float alpha = rim * (sunLit * 0.85 + forwardScatter + 0.15 * sunLit) * atmosphereDensity;
    vec3 finalColor = scatterColor * sunIntensity;

    gl_FragColor = vec4(finalColor, clamp(alpha, 0.0, 1.0));
  }
`;
