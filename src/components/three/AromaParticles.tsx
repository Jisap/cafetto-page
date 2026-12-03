"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const PARTICLE_COUNT = 120;

/**
 * Generador de números pseudoaleatorios determinista.
 * @description
 * A diferencia de `Math.random()`, esta función devuelve el mismo valor 
 * para la misma semilla (seed). Esto es CRÍTICO en gráficos 3D: garantiza 
 * que las posiciones iniciales de las partículas no cambien (no "parpadeen" 
 * o se reorganicen) cada vez que React hace un re-render del componente.
 */
function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x); // Devuelve un valor entre 0 y 1
}

/**
 * Sistema de partículas de aroma y polvo de café.
 *
 * @description
 * Renderiza 120 partículas que ascienden y oscilan suavemente, simulando 
 * el aroma del café. Utiliza `BufferGeometry` y `Float32Array` para un 
 * rendimiento óptimo, modificando los datos *in-place* en la CPU y 
 * sincronizándolos con la GPU solo cuando es necesario.
 *
 * @performance
 * - 0 asignaciones de memoria en el loop de animación (no se crean objetos nuevos por frame).
 * - `needsUpdate = true` es la forma más eficiente de actualizar geometrías dinámicas en Three.js.
 * - `depthWrite={false}` evita artefactos de renderizado entre partículas transparentes.
 */
export function AromaParticles() {
  const pointsRef = useRef<THREE.Points>(null);

  // useMemo inicializa TODOS los datos de las partículas UNA SOLA VEZ.
  // Devolvemos un objeto con la geometría y los arrays de datos auxiliares (velocidad, fase).
  const { geometry, speeds, phases } = useMemo(() => {
    // Arrays tipados de 32 bits: la forma más eficiente de manejar datos numéricos en WebGL
    const positions = new Float32Array(PARTICLE_COUNT * 3); // x, y, z por partícula
    const speedArr = new Float32Array(PARTICLE_COUNT);      // velocidad de ascenso
    const phaseArr = new Float32Array(PARTICLE_COUNT);      // desfase para la oscilación horizontal

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3; // Índice base para las coordenadas X, Y, Z de esta partícula

      // Posición inicial:
      // X: centrado en 1.55 (alineado con el grano de café), con dispersión de ±2.25 unidades
      positions[i3] = 1.55 + (seededRandom(i * 3 + 1) - 0.5) * 4.5;
      // Y: dispersión vertical de ±2.5 unidades
      positions[i3 + 1] = (seededRandom(i * 3 + 2) - 0.5) * 5;
      // Z: dispersión en profundidad de ±1.4 unidades
      positions[i3 + 2] = (seededRandom(i * 3 + 3) - 0.5) * 2.8;

      // Velocidad de ascenso única por partícula (entre 0.15 y 0.4)
      speedArr[i] = 0.15 + seededRandom(i * 7 + 4) * 0.25;

      // Fase inicial aleatoria (0 a 2π) para que no todas oscilen al unísono
      phaseArr[i] = seededRandom(i * 11 + 5) * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    // Vinculamos el array de posiciones a la geometría como un atributo
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    return { geometry: geo, speeds: speedArr, phases: phaseArr };
  }, []);

  // Limpieza de memoria de la GPU al desmontar
  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  // useFrame: el corazón de la animación. Se ejecuta ~60 veces por segundo.
  useFrame((state, delta) => {
    const points = pointsRef.current;
    if (!points) return;

    // Obtenemos una referencia directa al array de posiciones en la memoria
    const posAttr = points.geometry.attributes.position as THREE.BufferAttribute;
    const array = posAttr.array as Float32Array;
    const time = state.clock.elapsedTime;

    // Actualizamos cada partícula *in-place* (sin crear nuevos arrays)
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;

      // 1. Movimiento vertical (ascenso): velocidad * delta para ser independiente del framerate
      array[i3 + 1] += delta * speeds[i];

      // 2. Oscilación horizontal (viento/aroma): onda sinusoidal basada en el tiempo y la fase única
      array[i3] += Math.sin(time * 0.8 + phases[i]) * delta * 0.08;

      // 3. Lógica de "wrap-around" (bucle infinito):
      // Si la partícula sube demasiado (Y > 2.6), la teletransportamos abajo (Y = -2.6)
      // Esto crea la ilusión de un sistema de partículas infinito con solo 120 elementos.
      if (array[i3 + 1] > 2.6) {
        array[i3 + 1] = -2.6;
      }
    }

    // ¡CRÍTICO! Le dice a Three.js que el array de la CPU ha cambiado 
    // y que debe subir la nueva versión al buffer de la GPU.
    // Sin esto, la animación no se vería.
    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        color="#b87333"        // Color cobre/tostado, consistente con la paleta
        size={0.032}           // Tamaño muy pequeño para simular polvo/aroma sutil
        sizeAttenuation        // Hace que las partículas se vean más pequeñas cuanto más lejos estén de la cámara (perspectiva real)
        transparent            // Habilita el canal alfa
        opacity={0.55}         // Semi-transparente para que no distraigan del grano principal
        depthWrite={false}     // EVITA que las partículas se tapen entre sí de forma errónea. 
      // Regla de oro en Three.js para cualquier material con transparencia.
      />
    </points>
  );
}