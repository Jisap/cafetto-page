"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Vertex Shader del vapor.
 * @description
 * Aplica una deformación procedural a la geometría del plano para simular
 * el movimiento lateral orgánico del vapor al ascender.
 * - `sin(pos.y * 2.2 - uTime * 1.4)`: genera la onda sinusoidal que se desplaza en el tiempo.
 * - `* 0.16`: amplitud máxima del desplazamiento en unidades del mundo 3D.
 * - `* uv.y`: factor clave. Hace que el desplazamiento sea 0 en la base (uv.y = 0) 
 *   y máximo en la parte superior (uv.y = 1.0), imitando cómo el vapor se dispersa al subir.
 */
const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Ondulación lateral progresiva conforme sube el vapor
    float sway = sin(pos.y * 2.2 - uTime * 1.4) * 0.16 * uv.y;
    pos.x += sway;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

/**
 * Fragment Shader del vapor.
 * @description
 * Genera una textura de humo/vapor 100% procedural (sin imágenes externas) usando:
 * 1. Ruido de valor (Value Noise) y FBM (Fractional Brownian Motion) para la textura nubosa.
 * 2. Desplazamiento vertical continuo de las UVs para simular ascenso.
 * 3. Máscaras de borde (edgeX, edgeY) con smoothstep para difuminar los límites del plano 
 *    y evitar el aspecto de "rectángulo recortado".
 * 4. Umbralización del ruido (smoothstep en `n`) para crear zonas densas y zonas transparentes.
 */
const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  varying vec2 vUv;

  // Función hash pseudoaleatoria para generar ruido determinista
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  // Ruido de valor 2D (Value Noise) con interpolación suave (quintic)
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

  // Fractional Brownian Motion: suma múltiples octavas de ruido para crear detalle fractal
  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) { // 4 octavas son suficientes para humo suave
      value += amp * noise(p);
      p *= 2.05; // Escala la frecuencia
      amp *= 0.5; // Reduce la amplitud (contribución) de cada octava
    }
    return value;
  }

  void main() {
    // 1. Desplazamiento vertical continuo del ruido (simula ascenso)
    // vUv.x * 2.5: estira el ruido horizontalmente para que parezca más ancho
    // vUv.y * 3.2 - uTime * 0.35: estira verticalmente y lo desplaza hacia abajo 
    // (lo que visualmente se interpreta como que la textura sube)
    vec2 uv = vec2(vUv.x * 2.5, vUv.y * 3.2 - uTime * 0.35);
    float n = fbm(uv);

    // 2. Máscara suave en los 4 bordes para evitar cortes rectangulares bruscos
    // edgeX: fade in desde la izquierda (0.0 a 0.35) y fade out hacia la derecha (1.0 a 0.65)
    float edgeX = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
    // edgeY: fade in desde abajo (0.0 a 0.25) y fade out hacia arriba (1.0 a 0.15)
    float edgeY = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);

    // 3. Cálculo final del canal alfa:
    // - smoothstep(0.32, 0.85, n): convierte el ruido continuo en formas definidas (nubes)
    // - Se multiplica por las máscaras de borde y por 0.42 (opacidad base máxima)
    float alpha = smoothstep(0.32, 0.85, n) * edgeX * edgeY * 0.42;
    
    gl_FragColor = vec4(uColor, alpha);
  }
`;

/**
 * Estela orgánica de vapor/humo renderizada mediante un `ShaderMaterial` GLSL.
 *
 * @description
 * Simula el vapor que emana del café usando matemática procedural en la GPU.
 * Esto elimina la necesidad de cargar texturas PNG secuenciales o sprites, 
 * reduciendo drásticamente el peso del bundle y permitiendo una animación 
 * infinita y no repetitiva a 60fps.
 *
 * @performance
 * - 0 texturas cargadas (ahorro de red y memoria VRAM).
 * - `depthWrite: false` es crítico para que las capas de vapor se mezclen 
 *   correctamente entre sí y con el fondo sin generar artefactos de oclusión.
 * - La geometría del plano requiere segmentos (16, 32) para que la deformación 
 *   del Vertex Shader (`pos.x += sway`) se vea curva y suave, no angular.
 */
export function SteamShader() {
  // useMemo garantiza una única instancia del ShaderMaterial.
  // Recrearlo en cada render rompería la animación y causaría memory leaks en la GPU.
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          // Color cobre/tostado para que el vapor se integre con la paleta cálida
          uColor: { value: new THREE.Color("#b87333") },
        },
        transparent: true,      // Permite que el canal alfa del shader funcione
        depthWrite: false,      // Evita que el vapor "tape" objetos detrás de él en el Z-buffer
        side: THREE.DoubleSide, // Visible desde ambos lados (útil si la cámara rota)
      }),
    []
  );

  // Cleanup: libera la memoria de la GPU al desmontar el componente
  useEffect(() => {
    return () => material.dispose();
  }, [material]);

  // Inyecta el tiempo transcurrido en el shader en cada frame (60fps)
  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    // Posición: centrado en X con el grano (1.55), ligeramente elevado en Y (0.9), 
    // y detrás del grano en Z (-0.6) para dar sensación de profundidad.
    <mesh position={[1.55, 0.9, -0.6]} material={material}>
      {/* 
        args={[ancho, alto, segmentosAncho, segmentosAlto]}
        Los segmentos (16, 32) son OBLIGATORIOS aquí. 
        Sin ellos, el plano sería solo 1 cara (2 triángulos) y la deformación 
        sinusoidal del Vertex Shader no tendría vértices intermedios para doblarse, 
        resultando en un plano rígido que solo se inclina, no se ondula.
      */}
      <planeGeometry args={[2.2, 3.6, 16, 32]} />
    </mesh>
  );
}