import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppGate } from "@/components/app-gate";
import { AppShell } from "@/components/app-shell";
import { FinanceProvider } from "@/components/finance-provider";
import { PWARegister } from "@/components/pwa-register";

export const metadata: Metadata = {
  title: {
    default: "UangRumah — Keuangan keluarga, satu tempat",
    template: "%s · UangRumah",
  },
  description:
    "Aplikasi pencatatan dan perencanaan keuangan rumah tangga yang sederhana, lengkap, dan siap di-self-host.",
  applicationName: "UangRumah",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "UangRumah",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#176b4b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full">
        <FinanceProvider>
          <PWARegister />
          <AppGate>
            <AppShell>{children}</AppShell>
          </AppGate>
        </FinanceProvider>
      </body>
    </html>
  );
}