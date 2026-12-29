/**
 * Citadel Tide — Custom GLSL Shaders (Ocean Water, Daylight Sky Dome & Volumetric Beam)
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 */
import * as THREE from 'three';
import type { IslandTheme } from '../sim/types';

export const MAX_WATER_LOBES = 6;

export interface WaterShaderMaterial extends THREE.ShaderMaterial {
  uniforms: {
    uTime: { value: number };
    uShallowColor: { value: THREE.Color };
    uDeepColor: { value: THREE.Color };
    uSkyHorizon: { value: THREE.Color };
    uSunColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uFogColor: { value: THREE.Color };
    uFogDensity: { value: number };
    uLobeCount: { value: number };
    uLobes: { value: THREE.Vector4[] };
    uLobeRot: { value: number[] };
    uStorm: { value: number };
  };
}

export function createWaterMaterial(theme: IslandTheme, lobes: Array<{ x: number; z: number; rx: number; rz: number; rotY?: number }>): WaterShaderMaterial {
  const paddedLobes: THREE.Vector4[] = [];
  const paddedRots: number[] = [];
  const beachLobes = lobes.filter((_, i) => i < MAX_WATER_LOBES);
  for (let i = 0; i < MAX_WATER_LOBES; i++) {
    const l = beachLobes[i];
    if (l) {
      paddedLobes.push(new THREE.Vector4(l.x, l.z, Math.max(1, l.rx), Math.max(1, l.rz)));
      paddedRots.push(l.rotY ?? 0);
    } else {
      paddedLobes.push(new THREE.Vector4(9999, 9999, 1, 1));
      paddedRots.push(0);
    }
  }

  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uShallowColor: { value: new THREE.Color(theme.waterShallow) },
      uDeepColor: { value: new THREE.Color(theme.waterDeep) },
      uSkyHorizon: { value: new THREE.Color(theme.skyHorizon) },
      uSunColor: { value: new THREE.Color(theme.sunColor) },
      uSunDir: { value: new THREE.Vector3(theme.sunDir.x, theme.sunDir.y, theme.sunDir.z).normalize() },
      uFogColor: { value: new THREE.Color(theme.fogColor) },
      uFogDensity: { value: theme.fogDensity },
      uLobeCount: { value: beachLobes.length },
      uLobes: { value: paddedLobes },
      uLobeRot: { value: paddedRots },
      uStorm: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vWave;
      varying float vFogDepth;

      float waveHeight(vec2 p, float t) {
        float w = 0.0;
        w += sin(p.x * 0.24 + t * 1.15) * cos(p.y * 0.19 + t * 0.85) * 0.16;
        w += sin(p.x * 0.51 - p.y * 0.37 + t * 1.65) * 0.08;
        w += cos(p.x * 0.88 + p.y * 0.62 - t * 2.15) * 0.04;
        return w;
      }

      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        float h = waveHeight(world.xz, uTime);
        world.y += h;
        vWorldPos = world.xyz;
        vWave = h;
        vec4 mvPos = viewMatrix * world;
        vFogDepth = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform int uLobeCount;
      uniform vec4 uLobes[${MAX_WATER_LOBES}];
      uniform float uLobeRot[${MAX_WATER_LOBES}];
      uniform float uStorm;

      varying vec3 vWorldPos;
      varying float vWave;
      varying float vFogDepth;

      float islandDist(vec2 p) {
        float minD = 999.0;
        for (int i = 0; i < ${MAX_WATER_LOBES}; i++) {
          if (i >= uLobeCount) break;
          vec4 l = uLobes[i];
          vec2 d = p - l.xy;
          float c = cos(uLobeRot[i]);
          float s = sin(uLobeRot[i]);
          vec2 rd = vec2(d.x * c - d.y * s, d.x * s + d.y * c);
          float ellip = (length(rd / l.zw) - 1.0) * min(l.z, l.w);
          minD = min(minD, ellip);
        }
        return minD;
      }

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float dist = islandDist(p);

        // Compute fine animated water normal via procedural noise gradients
        float eps = 0.25;
        float t = uTime;
        float n0 = noise(p * 0.42 + vec2(t * 0.25, -t * 0.18)) * 0.65
                 + noise(p * 0.95 - vec2(t * 0.36, t * 0.28)) * 0.35;
        float nx = noise((p + vec2(eps, 0.0)) * 0.42 + vec2(t * 0.25, -t * 0.18)) * 0.65
                 + noise((p + vec2(eps, 0.0)) * 0.95 - vec2(t * 0.36, t * 0.28)) * 0.35;
        float nz = noise((p + vec2(0.0, eps)) * 0.42 + vec2(t * 0.25, -t * 0.18)) * 0.65
                 + noise((p + vec2(0.0, eps)) * 0.95 - vec2(t * 0.36, t * 0.28)) * 0.35;
        vec3 N = normalize(vec3((n0 - nx) * 2.1, 1.0, (n0 - nz) * 2.1));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 H = normalize(uSunDir + V);

        // Depth-based turquoise -> deep cerulean gradient
        float depthT = smoothstep(-0.2, 8.8, dist);
        vec3 baseWater = mix(uShallowColor, uDeepColor, depthT);

        // Storm darkening during boss waves
        baseWater = mix(baseWater, baseWater * vec3(0.58, 0.66, 0.78), uStorm * 0.72);

        // Subtle caustic brightness near shallows
        float caustic = pow(noise(p * 0.75 + vec2(sin(t * 0.6) * 0.8, t * 0.4)), 2.0);
        baseWater += vec3(0.18, 0.38, 0.36) * caustic * (1.0 - smoothstep(0.0, 5.5, dist)) * (1.0 - uStorm * 0.5);

        // Wave crest illumination
        baseWater += vec3(0.09, 0.16, 0.18) * smoothstep(0.04, 0.24, vWave);

        // Crisp Fresnel sky reflection
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
        vec3 col = mix(baseWater, mix(uSkyHorizon, uFogColor, 0.4), fresnel * 0.52);

        // Dual specular sun glints
        float specTight = pow(max(dot(N, H), 0.0), 120.0);
        float specSoft = pow(max(dot(N, H), 0.0), 22.0);
        col += uSunColor * (specTight * 1.45 + specSoft * 0.22) * (1.0 - uStorm * 0.4);

        // Animated sparkling shoreline foam rings around each island lobe
        float foamNoise = noise(p * 1.45 + vec2(t * 0.45, -t * 0.32));
        float primaryFoam = 1.0 - smoothstep(0.0, 1.35 + foamNoise * 0.55, dist);
        float rippleRing = sin(dist * 3.1 - t * 2.4 + foamNoise * 2.0);
        float secondaryFoam = smoothstep(0.62, 0.94, rippleRing) * (1.0 - smoothstep(0.2, 3.6, dist)) * 0.65;
        float foam = clamp(primaryFoam * 0.92 + secondaryFoam, 0.0, 1.0);
        vec3 foamColor = mix(vec3(0.95, 0.99, 1.0), vec3(0.75, 0.84, 0.92), uStorm * 0.5);
        col = mix(col, foamColor, foam * 0.88);

        // Subtle distant open-ocean sparkling flecks
        float glint = smoothstep(0.93, 0.99, noise(p * 2.4 + vec2(t * 0.85, t * 0.5)));
        col += uSunColor * glint * 0.22 * smoothstep(2.0, 12.0, dist) * (1.0 - uStorm * 0.7);

        // Exponential squared fog matching scene background
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    transparent: false,
  }) as WaterShaderMaterial;
}

export interface SkyShaderMaterial extends THREE.ShaderMaterial {
  uniforms: {
    uTime: { value: number };
    uZenith: { value: THREE.Color };
    uHorizon: { value: THREE.Color };
    uSunColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uMood: { value: number };
  };
}

export function createSkyMaterial(theme: IslandTheme): SkyShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uZenith: { value: new THREE.Color(theme.skyZenith) },
      uHorizon: { value: new THREE.Color(theme.skyHorizon) },
      uSunColor: { value: new THREE.Color(theme.sunColor) },
      uSunDir: { value: new THREE.Vector3(theme.sunDir.x, theme.sunDir.y, theme.sunDir.z).normalize() },
      uMood: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uMood;
      varying vec3 vDir;

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        float skyT = pow(clamp(d.y, 0.0, 1.0), 0.58);

        // Shift smoothly from crisp midday -> golden hour -> twilight storm
        vec3 goldenZenith = vec3(0.18, 0.28, 0.56);
        vec3 goldenHorizon = vec3(1.0, 0.72, 0.45);
        vec3 stormZenith = vec3(0.09, 0.14, 0.26);
        vec3 stormHorizon = vec3(0.32, 0.42, 0.55);

        float g = clamp(uMood * 2.0, 0.0, 1.0);
        float s = clamp((uMood - 0.5) * 2.0, 0.0, 1.0);
        vec3 zenith = mix(mix(uZenith, goldenZenith, g * 0.65), stormZenith, s * 0.85);
        vec3 horizon = mix(mix(uHorizon, goldenHorizon, g * 0.55), stormHorizon, s * 0.8);

        vec3 col = mix(horizon, zenith, skyT);

        // Subtle atmospheric horizon cloud wisps
        float cloudWave = sin(d.x * 9.0 + uTime * 0.03) * cos(d.z * 7.5 - uTime * 0.02);
        float band = smoothstep(0.04, 0.22, d.y) * (1.0 - smoothstep(0.22, 0.55, d.y));
        col += vec3(0.14, 0.15, 0.16) * max(0.0, cloudWave) * band * (1.0 - s * 0.6);

        // Radiant sun disc & golden atmospheric scattering halo
        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        float halo = pow(sunAmt, 10.0) * 0.48 + pow(sunAmt, 72.0) * 0.65;
        float disc = smoothstep(0.9965, 0.9988, sunAmt);
        col += uSunColor * (halo + disc * 2.2) * (1.0 - s * 0.72);

        // Ground bounce below horizon
        if (d.y < 0.0) {
          col = mix(horizon, zenith * 0.4, clamp(-d.y * 3.0, 0.0, 1.0));
        }

        // Mild brightness floor so sky feels airy & joyful
        col = mix(col, col * 1.05, h * 0.2);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }) as SkyShaderMaterial;
}

export function createLighthouseBeamMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xffe89c) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        // vUv.y = 0 at apex/end, 1 at lantern origin (cone height)
        float fade = smoothstep(0.0, 0.85, vUv.y);
        float alpha = fade * 0.26;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}
