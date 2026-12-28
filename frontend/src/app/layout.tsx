import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import ControlHint from "./_components/ControlHint";
import Nav from "./_components/Nav/Nav";


const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Contemporaneo",
  description: "Plataforma de musica clasica contemporanea",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" data-scroll-behavior="smooth">
      <head>
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className={inter.className}>
        <ControlHint />
        <Nav />
        {children}
      </body>
    </html>
  );
}
