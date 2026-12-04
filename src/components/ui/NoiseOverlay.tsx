/**
 * Capa global de grano analógico (ruido visual) SVG.
 *
 * @description
 * Añade una textura sutil de "grano de película" o ruido analógico a toda la interfaz.
 * Esto rompe la esterilidad digital de las pantallas modernas, aportando calidez
 * y una sensación táctil premium a la experiencia de la cafetería.
 *
 * @performance
 * - **Cero coste de red**: Usa un Data URI SVG inline, evitando peticiones HTTP extra.
 * - **Cero coste de JS**: La generación y animación (si la hubiera) corre 100% en la GPU
 *   a través del motor de renderizado del navegador, sin bloquear el hilo principal.
 * - **Tileable**: El SVG está diseñado para repetirse sin costuras visibles.
 *
 * @a11y
 * - `aria-hidden="true"`: Es puramente decorativo, los lectores de pantalla lo ignoran.
 * - `pointer-events-none`: Garantiza que esta capa nunca intercepte clicks, hovers
 *   o la selección de texto de los elementos que están visualmente por debajo.
 */
export function NoiseOverlay() {
  return (
    <div
      aria-hidden="true"
      // fixed inset-0: cubre todo el viewport y se mantiene fijo al hacer scroll
      // z-30: se sitúa por encima del contenido base, pero por debajo de modales/toasts (z-50)
      // opacity-[0.035]: extremadamente sutil (3.5%), solo perceptible de forma subconsciente
      // mix-blend-overlay: FUSIÓN CLAVE. En lugar de pintar gris encima, mezcla el ruido 
      // con los colores de fondo, aclarando las zonas claras y oscureciendo las oscuras, 
      // imitando perfectamente el grano de película real.
      className="pointer-events-none fixed inset-0 z-30 opacity-[0.035] mix-blend-overlay"
      style={{
        // Data URI de un SVG que genera ruido procedural:
        // - feTurbulence: filtro SVG nativo para generar patrones de ruido.
        // - type='fractalNoise': produce un ruido suave y orgánico (mejor que 'turbulence' para grano).
        // - baseFrequency='0.85': frecuencia alta = grano muy fino y denso.
        // - numOctaves='3': añade capas de detalle para que no parezca ruido digital barato.
        // - stitchTiles='stitch': TRUCO ESENCIAL. Hace que los bordes del SVG coincidan 
        //   perfectamente al repetirse, eliminando las líneas de corte visibles en el tileado.
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        // Tamaño del patrón repetido. 180px es lo suficientemente grande para que el ojo 
        // no detecte fácilmente la repetición, pero lo suficientemente pequeño para no 
        // sobrecargar la memoria de la GPU al renderizar el filtro.
        backgroundSize: "180px 180px",
      }}
    />
  );
}