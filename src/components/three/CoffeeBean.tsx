"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";

/**
 * Grano de café 3D esculpido proceduralmente e interactivo con el puntero.
 *
 * @description
 * Parte de una `SphereGeometry` y deforma sus vértices en `useMemo`:
 * - Estira el eje Y y aplana el eje Z para darle silueta ovalada.
 * - Talla la hendidura central con una curva S suave (`sin(y)`) en la cara frontal.
 * - Recalcula las normales (`computeVertexNormals`) para que la luz dibuje el surco.
 * En `useFrame`, interpola suavemente con `MathUtils.lerp` hacia la posición del ratón.
 */
export function CoffeeBean() {
  const groupRef = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const geometry = useMemo(() => {
    const geo = new THREE.SphereGeometry(1, 48, 48);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      // Silueta ovalada de grano de café
      x *= 0.88;
      y *= 1.32;
      z *= 0.68;

      // Hendidura central con ligera curva en S en la cara frontal (z > 0)
      if (z > 0) {
        const sCurve = 0.065 * Math.sin(y * 2.1);
        const distFromCrease = Math.abs(x - sCurve);
        const creaseDepth = Math.exp(-Math.pow(distFromCrease / 0.13, 2));
        z -= creaseDepth * 0.34 * Math.cos((y / 1.32) * (Math.PI / 2));
      }

      pos.setXYZ(i, x, y, z);
    }

    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const targetRotY = state.clock.elapsedTime * 0.25 + pointer.current.x * 0.55;
    const targetRotX = pointer.current.y * 0.35;

    group.rotation.y = THREE.MathUtils.lerp(
      group.rotation.y,
      targetRotY,
      Math.min(1, delta * 3.5)
    );
    group.rotation.x = THREE.MathUtils.lerp(
      group.rotation.x,
      targetRotX,
      Math.min(1, delta * 3.5)
    );
  });

  return (
    <Float speed={1.6} rotationIntensity={0.25} floatIntensity={0.45}>
      <group ref={groupRef} position={[1.55, 0.05, 0]} scale={0.95}>
        <mesh geometry={geometry}>
          <meshStandardMaterial
            color="#3b261d"
            roughness={0.38}
            metalness={0.18}
          />
        </mesh>
      </group>
    </Float>
  );
}
