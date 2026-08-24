/**
 * Cloud Layer Shader
 * Semi-transparent cloud rendering with delicate micro-scale lightning flashes.
 */

export const CloudVertexShader = /* glsl */ `
  varying vec3 vLocalPosition;
  varying vec3 vLocalNormal;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;
  varying vec2 vUv;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    vLocalPosition = position;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vLocalNormal = normalize(normal);
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const CloudFragmentShader = /* glsl */ `
  uniform sampler2D cloudMap;
  uniform vec3 localSunDirection;
  uniform vec3 sunDirection;
  uniform vec4 lightningData[8];  // Global lightning strikes: xyz = position, w = intensity * radius
  uniform float cloudOpacity;
  uniform float cloudBrightness;
  uniform float cloudScatter;
  uniform vec3 cloudColor;

  varying vec3 vLocalPosition;
  varying vec3 vLocalNormal;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;
  varying vec2 vUv;

  void main() {
    vec4 cloudTex = texture2D(cloudMap, vUv);
    
    float alpha = cloudTex.a * cloudOpacity;
    if (alpha <= 0.005) {
      discard;
    }

    vec3 localNormal = normalize(vLocalNormal);
    vec3 worldNormal = normalize(vWorldNormal);
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    vec3 localSun = normalize(localSunDirection);
    vec3 worldSun = normalize(sunDirection);

    // Direct sun illumination anchored to geography
    float NdotL = dot(localNormal, localSun);
    float dayFactor = smoothstep(-0.12, 0.20, NdotL);
    
    // Forward scattering
    float forwardScatter = pow(max(dot(viewDir, worldSun), 0.0), 3.0) * cloudScatter;

    // Sunset / twilight warm glow on cloud tops
    float twilightFactor = exp(-pow((NdotL - 0.01) / 0.09, 2.0));
    vec3 twilightTint = vec3(1.0, 0.55, 0.25) * twilightFactor * 0.8;

    // Lit and night colors
    vec3 litCloudColor = cloudColor * cloudBrightness * (0.12 + 0.88 * max(NdotL, 0.0) + forwardScatter) + twilightTint;
    vec3 nightCloudColor = cloudColor * 0.03;

    vec3 finalColor = mix(nightCloudColor, litCloudColor, dayFactor);
    float finalAlpha = alpha * (0.25 + 0.75 * dayFactor);

    // Pinpoint lightning flash illumination
    vec3 lightningColor = vec3(0.95, 0.98, 1.0);
    float totalLightning = 0.0;
    for (int i = 0; i < 8; i++) {
      if (lightningData[i].w > 0.0001) {
        float dist = length(vLocalPosition - lightningData[i].xyz);
        float radius = lightningData[i].w * 0.85;
        float flash = pow(smoothstep(radius, 0.0, dist), 2.8) * (lightningData[i].w / 0.08);
        totalLightning += flash;
      }
    }

    vec3 lightningGlow = lightningColor * totalLightning * max(alpha, 0.5) * 8.0;
    finalColor += lightningGlow;
    finalAlpha = max(finalAlpha, min(1.0, totalLightning * 3.0));

    gl_FragColor = vec4(finalColor, finalAlpha);
  }
`;
