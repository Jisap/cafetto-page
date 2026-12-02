"use client";

import { Canvas } from "@react-three/fiber";
import { AromaParticles } from "@/components/three/AromaParticles";
import { CoffeeBean } from "@/components/three/CoffeeBean";
import { SteamShader } from "@/components/three/SteamShader";

/**
 * Canvas 3D base del Hero con iluminación cálida de tostadero.
 *
 * @description
 * - `dpr={[1, 2]}` limita la resolución en pantallas Retina para mantener 60fps.
 * - `gl={{ alpha: true }}` deja el fondo transparente para integrarse sobre
 *   el color `crema` de Tailwind v4.
 * - `pointer-events-none` evita bloquear la selección de texto o el botón CTA.
 */
export function HeroCanvas() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 opacity-85"
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 5.5], fov: 42 }}
        gl={{ alpha: true, antialias: true }}
      >
        <ambientLight intensity={0.65} color="#f6f1ea" />
        <directionalLight
          position={[4, 5, 4]}
          intensity={1.8}
          color="#fff5e6"
        />
        <pointLight
          position={[-3, -2, 2]}
          intensity={1.4}
          color="#b87333"
        />
        <SteamShader />
        <CoffeeBean />
        <AromaParticles />
      </Canvas>
    </div>
  );
}
