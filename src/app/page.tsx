import { HeroSection } from "@/components/sections/HeroSection";

export default function Home() {
  return (
    <main className="flex-1 pt-16">
      <HeroSection />
      {/* Las siguientes secciones se irán añadiendo en commits posteriores */}
      <div id="historia" className="h-screen" />
      <div id="origenes" className="h-screen" />
      <div id="carta" className="h-screen" />
    </main>
  );
}
