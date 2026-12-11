import type { Metadata } from "next";
import "./globals.css";
import { SemSugestoes } from "@/components/SemSugestoes";

export const metadata: Metadata = {
  title: "Gestão do Grupo",
  description: "Gestão dos adultos do Grupo Escoteiro Arara Azul",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="bg-white text-gray-900 antialiased">
        <SemSugestoes />
        {children}
      </body>
    </html>
  );
}
