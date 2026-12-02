"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorInner;
  uniform vec3 uColorOuter;
  varying vec2 vUv;

  void main() {
    float dist = distance(vUv, vec2(0.5));
    float pulse = 1.0 + sin(uTime * 1.2) * 0.04;
    float glow = smoothstep(0.5 * pulse, 0.0, dist);
    glow = pow(glow, 2.2);

    vec3 color = mix(uColorOuter, uColorInner, glow);
    gl_FragColor = vec4(color, glow * 0.38);
  }
`;

/**
 * Halo radial cálido detrás del grano 3D para simular un efecto bloom ligero
 * sin el coste de un pase completo de post-procesado.
 */
export function WarmHalo() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uColorInner: { value: new THREE.Color("#b87333") },
          uColorOuter: { value: new THREE.Color("#f6f1ea") },
        },
        transparent: true,
        depthWrite: false,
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
    <mesh position={[1.55, 0.05, -1.2]} material={material}>
      <planeGeometry args={[5.5, 5.5]} />
    </mesh>
  );
}
