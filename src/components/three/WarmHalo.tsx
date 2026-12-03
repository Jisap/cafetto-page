"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Vertex shader del halo cálido.
 * @description
 * Simplemente pasa las coordenadas UV al fragment shader y calcula la posición
 * del vértice en pantalla. No hay deformación geométrica, solo proyección estándar.
 */
const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Fragment shader del halo cálido.
 * @description
 * Crea un gradiente radial con pulso sutil:
 * 1. Calcula la distancia desde el centro del plano (0.5, 0.5)
 * 2. Aplica un pulso sinusoidal al radio (±4% de variación)
 * 3. Usa smoothstep para crear un fade suave desde el centro hacia los bordes
 * 4. Aplica pow(2.2) para acentuar el glow en el centro (gamma correction visual)
 * 5. Mezcla dos colores (interior cobre, exterior crema) según la intensidad del glow
 * 6. La opacidad final es glow * 0.38 para que sea sutil y no sature la escena
 */
const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorInner;
  uniform vec3 uColorOuter;
  varying vec2 vUv;

  void main() {
    // Distancia desde el centro del plano (coordenadas UV van de 0 a 1)
    float dist = distance(vUv, vec2(0.5));
    
    // Pulso sutil: el radio del glow oscila ±4% con el tiempo
    // sin(uTime * 1.2) crea una oscilación suave, * 0.04 limita la amplitud
    float pulse = 1.0 + sin(uTime * 1.2) * 0.04;
    
    // smoothstep crea un fade suave: 
    // - En el borde exterior (0.5 * pulse) el valor es 0
    // - En el centro (0.0) el valor es 1
    // Esto crea un gradiente radial suave
    float glow = smoothstep(0.5 * pulse, 0.0, dist);
    
    // pow(2.2) acentúa el glow en el centro, haciendo que el centro sea más brillante
    // y los bordes más tenues (similar a gamma correction pero con propósito estético)
    glow = pow(glow, 2.2);

    // Mezcla los dos colores según la intensidad del glow:
    // - Donde glow es alto (centro), predomina uColorInner (cobre)
    // - Donde glow es bajo (bordes), predomina uColorOuter (crema)
    vec3 color = mix(uColorOuter, uColorInner, glow);
    
    // Opacidad final: glow * 0.38 para que sea sutil y no sature la escena
    gl_FragColor = vec4(color, glow * 0.38);
  }
`;

/**
 * Halo radial cálido detrás del grano 3D para simular un efecto bloom ligero
 * sin el coste de un pase completo de post-procesado.
 *
 * @description
 * Renderiza un plano con un shader personalizado que crea un gradiente radial
 * con pulso sutil. Simula el efecto bloom/glow que tendría una fuente de luz
 * cálida detrás del grano de café, pero con un coste de renderizado mínimo
 * (un solo draw call vs. múltiples pases de post-procesado).
 *
 * Optimizaciones:
 * - `useMemo` para crear el material una sola vez (evita recrearlo en cada render)
 * - `depthWrite: false` para que no interfiera con la profundidad de otros objetos
 * - `transparent: true` para permitir blending con el fondo
 * - `dispose()` en cleanup para liberar memoria de la GPU al desmontar
 *
 * @performance
 * Este enfoque es ~10x más eficiente que usar EffectComposer con UnrealBloomPass
 * para un efecto visual similar, ideal para mantener 60fps en dispositivos móviles.
 */
export function WarmHalo() {
  // useMemo asegura que el ShaderMaterial se crea UNA SOLA VEZ
  // Si no usáramos useMemo, se recrearía en cada render, lo que causaría:
  // 1. Fugas de memoria (el material anterior no se libera)
  // 2. Reinicio de las uniforms (perderíamos la animación)
  // 3. Coste innecesario de compilación del shader
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          // uTime se actualiza en cada frame para animar el pulso
          uTime: { value: 0 },
          // Color del centro del halo (cobre/tostado)
          uColorInner: { value: new THREE.Color("#b87333") },
          // Color de los bordes del halo (crema suave)
          uColorOuter: { value: new THREE.Color("#f6f1ea") },
        },
        // transparent: true permite que el alpha del shader funcione correctamente
        transparent: true,
        // depthWrite: false evita que este plano escriba en el depth buffer
        // Esto es crucial para que no bloquee el renderizado de objetos detrás de él
        depthWrite: false,
      }),
    [] // Array vacío: solo se ejecuta una vez al montar el componente
  );

  // Cleanup: libera la memoria de la GPU cuando el componente se desmonta
  // Sin esto, el material permanecería en memoria causando un memory leak
  useEffect(() => {
    return () => material.dispose();
  }, [material]);

  // useFrame se ejecuta en cada frame de animación (60fps típicamente)
  // Actualizamos uTime con el tiempo transcurrido del reloj de Three.js
  // Esto permite que el shader anime el pulso del halo
  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    // Plano 5.5x5.5 unidades posicionado ligeramente a la derecha y detrás del grano
    // position={[1.55, 0.05, -1.2]}:
    // - x=1.55: alineado con el grano (que está en x≈1.55)
    // - y=0.05: ligeramente arriba del centro para compensar la perspectiva
    // - z=-1.2: detrás del grano (que está en z=0) para crear profundidad
    <mesh position={[1.55, 0.05, -1.2]} material={material}>
      <planeGeometry args={[5.5, 5.5]} />
    </mesh>
  );
}