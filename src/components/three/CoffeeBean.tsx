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
 *
 * @performance
 * - La geometría se calcula UNA SOLA VEZ en `useMemo` y se cachea.
 * - El tracking del mouse usa un listener global con `{ passive: true }` para no bloquear el scroll.
 * - `computeVertexNormals()` es costoso pero solo se ejecuta una vez al montar.
 *
 * @a11y
 * El componente es puramente visual/decorativo. La accesibilidad se gestiona 
 * en el componente padre (`HeroCanvas`) con `aria-hidden="true"`.
 */
export function CoffeeBean() {
  // Referencia al grupo 3D para aplicar rotaciones en el loop de animación
  const groupRef = useRef<THREE.Group>(null);

  // Ref para trackear la posición normalizada del mouse (-1 a 1)
  // Usamos ref en lugar de state para evitar re-renders en cada movimiento del mouse
  const pointer = useRef({ x: 0, y: 0 });

  // Efecto para capturar el movimiento del mouse globalmente
  // Se registra una sola vez al montar (array de dependencias vacío)
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Convertimos coordenadas de pantalla (0 a window.width) a espacio normalizado (-1 a 1)
      // Esto permite que el grano "mire" hacia el cursor de forma proporcional
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      // Invertimos el eje Y porque las coordenadas de pantalla crecen hacia abajo,
      // pero en 3D el eje Y positivo es hacia arriba
      pointer.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    // passive: true mejora el rendimiento al indicar al navegador que este listener
    // no llamará a preventDefault(), permitiendo optimizaciones de scroll/touch
    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // useMemo es CRÍTICO aquí: la geometría se calcula UNA SOLA VEZ
  // Si no usáramos useMemo, se recalcularía en cada render (60fps), colapsando el rendimiento
  const geometry = useMemo(() => {
    // Empezamos con una esfera de radio 1 con 48 segmentos (suficiente para suavidad)
    const geo = new THREE.SphereGeometry(1, 48, 48);
    const pos = geo.attributes.position;

    // Iteramos sobre cada vértice de la esfera y lo deformamos
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      // === DEFORMACIÓN 1: Silueta ovalada de grano de café ===
      // Escalamos cada eje de forma no uniforme para crear la forma elíptica característica
      x *= 0.88;  // Ligeramente más estrecho en X
      y *= 1.32;  // Más alargado verticalmente (forma de haba)
      z *= 0.68;  // Aplastado en profundidad para dar sensación de grano

      // === DEFORMACIÓN 2: Hendidura central con curva en S ===
      // Solo aplicamos esto en la cara frontal (z > 0) para simular el surco del grano
      if (z > 0) {
        // Curva sinusoidal que hace que la hendidura no sea recta, sino que siga una S suave
        // sin(y * 2.1) crea ~1 ciclo completo a lo largo del grano
        // 0.065 es la amplitud máxima del desplazamiento lateral
        const sCurve = 0.065 * Math.sin(y * 2.1);

        // Distancia horizontal desde el vértice actual hasta la línea central curva
        const distFromCrease = Math.abs(x - sCurve);

        // Función gaussiana (exp(-x^2)) para crear un decaimiento suave de la profundidad
        // Cuanto más lejos del centro, menos profunda es la hendidura
        // distFromCrease / 0.13 normaliza la distancia (0.13 es el "ancho" del surco)
        const creaseDepth = Math.exp(-Math.pow(distFromCrease / 0.13, 2));

        // Restamos profundidad en Z para "tallar" el surco
        // Multiplicamos por cos((y / 1.32) * (PI / 2)) para que la hendidura sea más profunda
        // en el centro vertical del grano y se desvanezca hacia los extremos (polos)
        z -= creaseDepth * 0.34 * Math.cos((y / 1.32) * (Math.PI / 2));
      }

      // Aplicamos las nuevas coordenadas al vértice
      pos.setXYZ(i, x, y, z);
    }

    // RECALCULAR NORMALES es OBLIGATORIO después de deformar vértices
    // Las normales originales apuntaban hacia afuera de la esfera perfecta.
    // Sin recalcularlas, la iluminación se vería incorrecta (plana o invertida en el surco)
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Cleanup: libera la geometría de la memoria de la GPU al desmontar
  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  // useFrame se ejecuta ~60 veces por segundo para animar la rotación
  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;

    // Rotación objetivo en Y:
    // - state.clock.elapsedTime * 0.25: rotación continua lenta (1 vuelta cada ~25 segundos)
    // - pointer.current.x * 0.55: inclinación adicional basada en la posición horizontal del mouse
    const targetRotY = state.clock.elapsedTime * 0.25 + pointer.current.x * 0.55;

    // Rotación objetivo en X: basada solo en la posición vertical del mouse
    const targetRotX = pointer.current.y * 0.35;

    // Interpolación lineal (lerp) para transiciones suaves
    // delta * 3.5 controla la velocidad de la interpolación (más alto = más rápido)
    // Math.min(1, ...) asegura que el factor no exceda 1 en frames con delta grande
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
    // Float de @react-three/drei añade una animación "flotante" idle automática
    // speed={1.6}: velocidad de la oscilación
    // rotationIntensity={0.25}: cuánto rota mientras flota
    // floatIntensity={0.45}: cuánto se desplaza verticalmente
    <Float speed={1.6} rotationIntensity={0.25} floatIntensity={0.45}>
      {/* 
        position={[1.55, 0.05, 0]}: alineado con el vapor y sparkles en X,
        ligeramente elevado en Y para compensar perspectiva
        scale={0.95}: ligeramente más pequeño que el tamaño base (1.0) para que quepa en la escena
      */}
      <group ref={groupRef} position={[1.55, 0.05, 0]} scale={0.95}>
        <mesh geometry={geometry}>
          <meshStandardMaterial
            color="#3b261d"     // Marrón oscuro tostado
            roughness={0.38}    // Semi-brillante (no completamente mate, no espejo)
            metalness={0.18}    // Ligero brillo metálico para simular aceites del café
          />
        </mesh>
      </group>
    </Float>
  );
}