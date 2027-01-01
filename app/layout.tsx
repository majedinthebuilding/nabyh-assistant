import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "مساعد نبيه — نسخة تجريبية",
  description: "وكيل ذكاء اصطناعي تجريبي لبرامج وطلبات مؤسسة نبيه القانونية (بيانات وهمية).",
  robots: { index: false }, // a demo: keep it out of search engines
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // lang="ar" + dir="rtl" make the whole page right-to-left.
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
