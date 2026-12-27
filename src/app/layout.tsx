import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { MotionProvider } from "@/components/MotionProvider";
import { AuthProvider } from "@/lib/auth";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });

export const metadata: Metadata = {
  title: "Liga · App del equipo",
  description: "Calendario, asistencia, cartas de jugador, torneos y mercado de la liga.",
  appleWebApp: { capable: true, title: "Liga", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0b1c14",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${archivo.variable} h-full antialiased`}>
      <body className="min-h-full">
        <MotionProvider>
          <AuthProvider>{children}</AuthProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
