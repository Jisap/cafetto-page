"use client";

import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uHover;
  uniform float uTime;
  uniform vec2 uMouse;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    float dist = distance(uv, uMouse);
    float ripple = sin(dist * 18.0 - uTime * 4.5) * exp(-dist * 4.5);

    vec2 offset = normalize(uv - uMouse + 0.0001) * ripple * 0.035 * uHover;

    // Sutil aberración cromática en los bordes de la onda líquida
    float r = texture2D(uTexture, uv + offset * 1.15).r;
    float g = texture2D(uTexture, uv + offset).g;
    float b = texture2D(uTexture, uv + offset * 0.85).b;

    gl_FragColor = vec4(r, g, b, 1.0);
  }
`;

interface LiquidPlaneProps {
  src: string;
  hoveredRef: MutableRefObject<boolean>;
  mouseRef: MutableRefObject<THREE.Vector2>;
}

function LiquidPlane({ src, hoveredRef, mouseRef }: LiquidPlaneProps) {
  const texture = useTexture(src);
  const { viewport } = useThree();

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTexture: { value: texture },
          uHover: { value: 0 },
          uTime: { value: 0 },
          uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        },
      }),
    [texture]
  );

  useEffect(() => {
    return () => material.dispose();
  }, [material]);

  useFrame((state, delta) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uHover.value = THREE.MathUtils.lerp(
      material.uniforms.uHover.value,
      hoveredRef.current ? 1 : 0,
      Math.min(1, delta * 6)
    );
    (material.uniforms.uMouse.value as THREE.Vector2).lerp(
      mouseRef.current,
      Math.min(1, delta * 8)
    );
  });

  return (
    <mesh scale={[viewport.width, viewport.height, 1]} material={material}>
      <planeGeometry args={[1, 1, 1, 1]} />
    </mesh>
  );
}

interface LiquidImageProps {
  src: string;
  alt: string;
  className?: string;
}

/**
 * Imagen WebGL con distorsión líquida y aberración cromática sutil al hover.
 */
export function LiquidImage({ src, alt, className = "" }: LiquidImageProps) {
  const hoveredRef = useRef(false);
  const mouseRef = useRef(new THREE.Vector2(0.5, 0.5));

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseRef.current.set(
      (e.clientX - rect.left) / rect.width,
      1 - (e.clientY - rect.top) / rect.height
    );
  };

  return (
    <div
      data-cursor="Ondular"
      onMouseEnter={() => {
        hoveredRef.current = true;
      }}
      onMouseLeave={() => {
        hoveredRef.current = false;
      }}
      onMouseMove={handleMouseMove}
      className={`relative h-full w-full overflow-hidden ${className}`}
      role="img"
      aria-label={alt}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 1], fov: 50 }}
        gl={{ antialias: true }}
      >
        <Suspense fallback={null}>
          <LiquidPlane
            src={src}
            hoveredRef={hoveredRef}
            mouseRef={mouseRef}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
