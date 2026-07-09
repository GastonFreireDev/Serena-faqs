import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chanti Brows — Preguntas frecuentes",
  description: "Chat de preguntas frecuentes de Chanti Brows",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="h-full min-h-screen flex flex-col">{children}</body>
    </html>
  );
}
