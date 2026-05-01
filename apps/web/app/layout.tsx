import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import localFont from "next/font/local";
import { AppProviders } from "@/components/providers/app-providers";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-sans",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: "Pellas RAG Dashboard",
  description:
    "Dashboard autenticado con Clerk, frontend preparado para Convex y experiencia de chat + RAG con enfoque anti alucinacion.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" className={`${geistSans.variable} dark`} suppressHydrationWarning>
        <body className={`${geistMono.variable} font-sans antialiased`}>
          <AppProviders>
            <TooltipProvider>{children}</TooltipProvider>
          </AppProviders>
        </body>
      </html>
    </ClerkProvider>
  );
}
