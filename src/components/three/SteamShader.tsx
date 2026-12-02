"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Ondulación lateral progresiva conforme sube el vapor (uv.y -> 1.0)
    float sway = sin(pos.y * 2.2 - uTime * 1.4) * 0.16 * uv.y;
    pos.x += sway;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  varying vec2 vUv;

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

  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      value += amp * noise(p);
      p *= 2.05;
      amp *= 0.5;
    }
    return value;
  }

  void main() {
    // Desplazamiento vertical continuo del ruido
    vec2 uv = vec2(vUv.x * 2.5, vUv.y * 3.2 - uTime * 0.35);
    float n = fbm(uv);

    // Máscara suave en los 4 bordes para evitar cortes rectangulares
    float edgeX = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
    float edgeY = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);

    float alpha = smoothstep(0.32, 0.85, n) * edgeX * edgeY * 0.42;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

/**
 * Estela orgánica de vapor/humo renderizada mediante un `ShaderMaterial` GLSL.
 */
export function SteamShader() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color("#b87333") },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    []
  );

  useEffect(() => {
    return () => material.dispose();
  }, [material]);

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <mesh position={[1.55, 0.9, -0.6]} material={material}>
      <planeGeometry args={[2.2, 3.6, 16, 32]} />
    </mesh>
  );
}
