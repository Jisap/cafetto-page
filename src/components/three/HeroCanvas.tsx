"use client";

import { Suspense, useEffect, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { AromaParticles } from "@/components/three/AromaParticles";
import { CoffeeBean } from "@/components/three/CoffeeBean";
import { SteamShader } from "@/components/three/SteamShader";
import { WarmHalo } from "@/components/three/WarmHalo";

/**
 * Sincroniza la cámara 3D con el progreso de scroll del Hero.
 * Al hacer scroll hacia abajo, la cámara se acerca sutilmente y bascula hacia arriba.
 */
function ScrollCameraRig() {
  useFrame(({ camera }, delta) => {
    const progress = Math.min(1, Math.max(0, window.scrollY / window.innerHeight));
    const targetZ = 5.5 - progress * 1.4;
    const targetY = progress * 0.65;
    const targetRotX = -progress * 0.12;

    const factor = Math.min(1, delta * 4);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, factor);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, factor);
    camera.rotation.x = THREE.MathUtils.lerp(camera.rotation.x, targetRotX, factor);
  });

  return null;
}

/**
 * Canvas 3D base del Hero con iluminación cálida de tostadero.
 *
 * @description
 * Componente decorativo que renderiza una escena 3D con:
 * - Grano de café central (CoffeeBean)
 * - Vapor animado con shader (SteamShader)
 * - Partículas de aroma flotando (AromaParticles)
 * - Halo cálido de fondo (WarmHalo)
 * - Sparkles dorados para dar vida
 *
 * Características técnicas:
 * - `dpr={[1, 2]}` limita la resolución en pantallas Retina para mantener 60fps
 * - `gl={{ alpha: true }}` deja el fondo transparente para integrarse sobre
 *   el color `crema` de Tailwind v4
 * - `pointer-events-none` evita bloquear la selección de texto o el botón CTA
 * - Respeta `prefers-reduced-motion` para accesibilidad (no renderiza si está activo)
 *
 * @requires Suspense - Los componentes 3D pueden cargar asíncronamente
 * @a11y aria-hidden="true" - Es decorativo, no aporta información semántica
 */
export function HeroCanvas() {
  // Estado para detectar si el usuario prefiere movimiento reducido
  // Si es true, el componente no renderiza nada (return null)
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    // Detecta la preferencia del sistema operativo/navegador
    setReducedMotion(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }, []);

  // Si el usuario prefiere movimiento reducido, no renderizar el canvas 3D
  // Esto es importante para usuarios con vestibular disorders o epilepsia
  if (reducedMotion) return null;

  return (
    // Contenedor absoluto que cubre toda la sección Hero
    // pointer-events-none permite hacer click/seleccionar texto a través del canvas
    // opacity-85 da una ligera transparencia para integrar mejor con el fondo
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 opacity-85"
    >
      <Canvas
        dpr={[1, 2]} // Device Pixel Ratio: mínimo 1, máximo 2 (evita renderizar a 3x en Retina)
        camera={{ position: [0, 0, 5.5], fov: 42 }} // Cámara frontal, FOV estrecho para efecto teleobjetivo
        gl={{ alpha: true, antialias: true }} // Fondo transparente + antialiasing suave
      >
        {/* Suspense permite que los componentes 3D carguen asíncronamente
            fallback={null} significa que no muestra nada mientras cargan */}
        <Suspense fallback={null}>
          {/* === ILUMINACIÓN ===
              Múltiples luces para crear ambiente de tostadero cálido */}

          {/* Luz ambiente base: ilumina todo uniformemente con tono crema */}
          <ambientLight intensity={0.65} color="#f6f1ea" />

          {/* Luz direccional principal: simula luz de ventana/tostadero desde arriba-derecha */}
          <directionalLight
            position={[4, 5, 4]}
            intensity={1.8}
            color="#fff5e6" // Tono cálido amarillento
          />

          {/* Luz puntual lateral: añade profundidad y tono cobre desde abajo-izquierda */}
          <pointLight
            position={[-3, -2, 2]}
            intensity={1.4}
            color="#b87333" // Color cobre/tostado
          />

          {/* Luz direccional de relleno: suaviza sombras desde atrás-izquierda */}
          <directionalLight
            position={[-4, 2, -3]}
            intensity={1.2}
            color="#d9c5b2" // Tono latte suave
          />

          {/* === COMPONENTES 3D === */}

          {/* Rig de cámara ligado al scroll */}
          <ScrollCameraRig />

          {/* Halo cálido de fondo: gradiente radial que da profundidad y ambiente */}
          <WarmHalo />

          {/* Vapor animado con shader: simula el humo del café caliente */}
          <SteamShader />

          {/* Grano de café 3D central: el protagonista de la escena */}
          <CoffeeBean />

          {/* Partículas de aroma: puntos flotantes que simulan moléculas aromáticas */}
          <AromaParticles />

          {/* Sparkles dorados de drei: añade destellos sutiles para dar vida
              position={[1.55, 0.1, 0]} los coloca ligeramente a la derecha del grano
              count={28} número de partículas
              scale={4} tamaño del área donde aparecen
              size={1.6} tamaño individual de cada sparkle
              speed={0.3} velocidad de animación lenta para elegancia
              opacity={0.45} semi-transparentes para no distraer
              color="#b87333" tono cobre consistente con la paleta */}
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