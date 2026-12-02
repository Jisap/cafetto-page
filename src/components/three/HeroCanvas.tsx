"use client";

import { Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import { AromaParticles } from "@/components/three/AromaParticles";
import { CoffeeBean } from "@/components/three/CoffeeBean";
import { SteamShader } from "@/components/three/SteamShader";
import { WarmHalo } from "@/components/three/WarmHalo";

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
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setReducedMotion(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }, []);

  if (reducedMotion) return null;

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
        <Suspense fallback={null}>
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
          <directionalLight
            position={[-4, 2, -3]}
            intensity={1.2}
            color="#d9c5b2"
          />
          <WarmHalo />
          <SteamShader />
          <CoffeeBean />
          <AromaParticles />
          <Sparkles
            position={[1.55, 0.1, 0]}
            count={28}
            scale={4}
            size={1.6}
            speed={0.3}
            opacity={0.45}
            color="#b87333"
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
