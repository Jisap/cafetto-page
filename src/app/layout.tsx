import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { MotionProvider } from "@/components/animations/MotionProvider";
import { Preloader } from "@/components/animations/Preloader";
import { SmoothScrollProvider } from "@/components/animations/SmoothScrollProvider";
import { CartDrawer } from "@/components/ui/CartDrawer";
import { CustomCursor } from "@/components/ui/CustomCursor";
import { Footer } from "@/components/ui/Footer";
import { Navbar } from "@/components/ui/Navbar";
import { NoiseOverlay } from "@/components/ui/NoiseOverlay";
import { ScrollProgressBar } from "@/components/ui/ScrollProgressBar";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { CartProvider } from "@/lib/cart-context";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Cafetto — Café de Especialidad & Tostadores",
  description:
    "Laboratorio de café de especialidad, tostado artesanal y experiencias sensoriales.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-crema text-espresso selection:bg-caramel/20 selection:text-espresso">
        <MotionProvider>
          <CartProvider>
          <ToastProvider>
            <NoiseOverlay />
            <ScrollProgressBar />
            <CustomCursor />
            <Preloader />
            <Navbar />
            <CartDrawer />
            <SmoothScrollProvider>
              <div className="relative z-10 flex flex-1 flex-col bg-background">
                {children}
              </div>
              <Footer />
            </SmoothScrollProvider>
          </ToastProvider>
          </CartProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
