"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const PARTICLE_COUNT = 120;

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Sistema de partículas de aroma y polvo de café en `useFrame`.
 *
 * @description
 * Actualiza el `Float32Array` de posiciones *in-place* sin crear objetos nuevos
 * por frame y marca `needsUpdate = true` para subir el buffer a la GPU.
 */
export function AromaParticles() {
  const pointsRef = useRef<THREE.Points>(null);

  const { geometry, speeds, phases } = useMemo(() => {
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const speedArr = new Float32Array(PARTICLE_COUNT);
    const phaseArr = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      positions[i3] = 1.55 + (seededRandom(i * 3 + 1) - 0.5) * 4.5;
      positions[i3 + 1] = (seededRandom(i * 3 + 2) - 0.5) * 5;
      positions[i3 + 2] = (seededRandom(i * 3 + 3) - 0.5) * 2.8;

      speedArr[i] = 0.15 + seededRandom(i * 7 + 4) * 0.25;
      phaseArr[i] = seededRandom(i * 11 + 5) * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    return { geometry: geo, speeds: speedArr, phases: phaseArr };
  }, []);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  useFrame((state, delta) => {
    const points = pointsRef.current;
    if (!points) return;

    const posAttr = points.geometry.attributes
      .position as THREE.BufferAttribute;
    const array = posAttr.array as Float32Array;
    const time = state.clock.elapsedTime;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      array[i3 + 1] += delta * speeds[i];
      array[i3] += Math.sin(time * 0.8 + phases[i]) * delta * 0.08;

      if (array[i3 + 1] > 2.6) {
        array[i3 + 1] = -2.6;
      }
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        color="#b87333"
        size={0.032}
        sizeAttenuation
        transparent
        opacity={0.55}
        depthWrite={false}
      />
    </points>
  );
}
