import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/golos-text";
import "./globals.css";

export const metadata: Metadata = {
  title: "Итог встречи",
  description: "Вставьте расшифровку встречи и получите краткое резюме со списком задач.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
