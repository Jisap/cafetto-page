import Link from "next/link";
import { TextReveal } from "@/components/animations/TextReveal";
import { ImageReveal } from "@/components/animations/ImageReveal";

const CURVAS_TUESTE = [
  {
    fase: "01 · Secado",
    tiempo: "0:00 – 4:30",
    temp: "160 °C",
    detalle:
      "Evaporación controlada de la humedad residual del grano verde sin arrebatar la superficie.",
  },
  {
    fase: "02 · Maillard",
    tiempo: "4:30 – 8:15",
    temp: "192 °C",
    detalle:
      "Desarrollo de azúcares y aminoácidos: aquí nacen las notas a panela, cacao y frutos secos.",
  },
  {
    fase: "03 · Primer Crack",
    tiempo: "8:15 – 10:10",
    temp: "204 °C",
    detalle:
      "Expansión interna del grano y liberación de volátiles florales. Cortamos el tueste según el perfil.",
  },
];

export default function TostaderoPage() {
  return (
    <main className="mx-auto flex-1 max-w-7xl px-6 pt-32 pb-24 md:px-12">
      <div className="mb-12 flex items-center justify-between font-mono text-xs uppercase tracking-widest text-roast/60">
        <span>Cafetto Lab · Madrid</span>
        <Link
          href="/"
          className="underline underline-offset-4 transition-colors hover:text-espresso"
        >
          ← Volver al inicio
        </Link>
      </div>

      <TextReveal
        as="h1"
        text="El tostadero detrás de cada taza."
        className="max-w-4xl font-serif text-5xl italic leading-[0.98] text-espresso md:text-8xl"
      />

      <p className="mt-8 max-w-2xl text-lg leading-relaxed text-roast/80">
        Tostamos en lotes de 12 kg cada semana en nuestro taller de Chamberí,
        registrando cada curva de temperatura para repetir la excelencia en cada
        cosecha.
      </p>

      <ImageReveal className="mt-14 aspect-[4/3] w-full rounded-2xl md:aspect-[21/9]">
        <img
          src={encodeURI("/café artesanal-07.png")}
          alt="Tostadero artesanal de Cafetto"
          className="h-full w-full object-cover"
        />
      </ImageReveal>

      <div className="mt-20 grid gap-6 md:grid-cols-3">
        {CURVAS_TUESTE.map((item) => (
          <div
            key={item.fase}
            className="rounded-2xl border border-espresso/10 bg-latte/25 p-8"
          >
            <div className="flex items-center justify-between font-mono text-xs uppercase tracking-widest text-caramel">
              <span>{item.fase}</span>
              <span>{item.temp}</span>
            </div>
            <p className="mt-3 font-serif text-3xl italic text-espresso">
              {item.tiempo}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-roast/80">
              {item.detalle}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-16 grid gap-6 md:grid-cols-2">
        <ImageReveal className="aspect-[16/10] w-full rounded-2xl">
          <img
            src={encodeURI("/café artesanal-08.png")}
            alt="Granos recién tostados en el taller de Chamberí"
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </ImageReveal>
        <ImageReveal className="aspect-[16/10] w-full rounded-2xl">
          <img
            src="/56c75670-5516-48e6-bd45-afb174683adb.png"
            alt="Barra de extracción de Cafetto"
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </ImageReveal>
      </div>
    </main>
  );
}
