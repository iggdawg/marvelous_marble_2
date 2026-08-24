/**
 * Earth Surface Shaders
 * Matte finish with delicate micro-scale lightning ground illumination.
 */

export const EarthVertexShader = /* glsl */ `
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

export const EarthFragmentShader = /* glsl */ `
  uniform sampler2D dayMap;
  uniform sampler2D nightMap;
  uniform sampler2D specularMap;
  uniform sampler2D cloudMap;

  uniform vec3 localSunDirection;  // Geographic subsolar vector
  uniform vec3 sunDirection;       // World-space sun vector
  uniform vec4 lightningData[8];   // Global lightning strikes: xyz = position, w = intensity * radius
  uniform float cloudShadowIntensity;
  uniform float cloudShadowOffset;
  uniform float nightLightsIntensity;
  uniform float atmosphereTintStrength;
  uniform float dayBrightness;

  varying vec3 vLocalPosition;
  varying vec3 vLocalNormal;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;
  varying vec2 vUv;

  void main() {
    vec3 localNormal = normalize(vLocalNormal);
    vec3 worldNormal = normalize(vWorldNormal);
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    vec3 localSun = normalize(localSunDirection);

    // Textures
    vec4 dayTex = texture2D(dayMap, vUv);
    vec4 nightTex = texture2D(nightMap, vUv);
    vec4 specTex = texture2D(specularMap, vUv);

    // Water mask (1.0 for ocean water, 0.0 for land)
    float isWater = smoothstep(0.04, 0.35, specTex.r);

    // Deep sapphire oceanic grading matching Marvelous Marble
    vec3 oceanBase = pow(dayTex.rgb, vec3(0.92)) * 0.70 + vec3(0.015, 0.065, 0.18);
    vec3 oceanColor = mix(oceanBase, vec3(0.02, 0.10, 0.25), 0.55);

    // Bright, vibrant continental landmass grading (Pixel Marvelous Marble color science)
    vec3 landColor = pow(dayTex.rgb, vec3(0.78)) * 1.55;
    
    // Foliage & vegetation boost
    float greenDominance = max(landColor.g - (landColor.r * 0.6 + landColor.b * 0.4), 0.0);
    landColor += vec3(-0.02, greenDominance * 0.45, -0.01);
    
    // Desert warm ochre vibrancy
    float desertFactor = max(landColor.r - landColor.b, 0.0) * (1.0 - isWater);
    landColor += vec3(desertFactor * 0.15, desertFactor * 0.08, 0.0);

    // Combined distinct surface texture
    vec3 surfaceColor = mix(landColor, oceanColor, isWater);

    // Geographic solar lighting
    float NdotL = dot(localNormal, localSun);
    
    // Smooth day/night terminator transition
    float dayFactor = smoothstep(-0.08, 0.14, NdotL);
    
    // Golden twilight band along the terminator
    float twilightFactor = exp(-pow((NdotL - 0.01) / 0.06, 2.0));
    vec3 twilightColor = vec3(1.0, 0.45, 0.15) * 0.55;

    // Atmospheric wrap diffuse lighting
    float wrapDiffuse = pow(clamp((NdotL + 0.15) / 1.15, 0.0, 1.0), 0.72);
    float diffuse = mix(wrapDiffuse, pow(clamp((NdotL + 0.05) / 1.05, 0.0, 1.0), 0.85), isWater);

    // Dynamic cloud shadow projection
    vec2 shadowUv = vUv - vec2(localSun.x, localSun.y) * (cloudShadowOffset * 0.005);
    vec4 shadowCloudTex = texture2D(cloudMap, shadowUv);
    float cloudShadow = 1.0 - (shadowCloudTex.a * cloudShadowIntensity * smoothstep(-0.02, 0.2, NdotL));

    // Daylight illumination (clean matte finish)
    vec3 dayColor = surfaceColor * (dayBrightness * 1.15) * (0.08 + 0.92 * diffuse);
    dayColor += twilightColor * twilightFactor;
    dayColor *= cloudShadow;

    // Night side: High-contrast warm city lights on continents
    vec3 cityLights = pow(nightTex.rgb, vec3(0.85)) * vec3(1.5, 1.15, 0.75) * nightLightsIntensity * 2.2;
    vec3 nightAmbient = surfaceColor * vec3(0.012, 0.018, 0.030);
    vec3 nightColor = cityLights + nightAmbient;

    // Blend between Day and Night across the persistent terminator
    vec3 finalColor = mix(nightColor, dayColor, dayFactor);

    // Subtle atmospheric ocean/land tint
    finalColor = mix(finalColor, finalColor * vec3(0.96, 1.02, 1.06), atmosphereTintStrength);

    // Pinpoint ground splash from lightning
    vec3 lightningColor = vec3(0.92, 0.96, 1.0);
    float totalLightning = 0.0;
    for (int i = 0; i < 8; i++) {
      if (lightningData[i].w > 0.0001) {
        float dist = length(vLocalPosition - lightningData[i].xyz);
        float radius = lightningData[i].w * 0.70;
        float flash = pow(smoothstep(radius, 0.0, dist), 2.8) * (lightningData[i].w / 0.08);
        totalLightning += flash;
      }
    }
    finalColor += lightningColor * totalLightning * 4.5;

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;
