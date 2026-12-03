import type { Metadata } from "next";
import localFont from 'next/font/local';
import "@/app/globals.css";
import { Toaster } from "sonner";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";

const geistSans = localFont({
  src: [
    {
      path: "../public/fonts/Geist-Variable.woff2",
      weight: "100 900",
      style: "normal",
    },
    {
      path: "../public/fonts/Geist-Italic-Variable.woff2",
      weight: "100 900",
      style: "italic",
    },
  ],
  variable: "--font-geist-sans",
});

export const metadata: Metadata = {
  title: "OpenBSD Device Support Database",
  description: "A searchable database of OpenBSD supported devices, including links to driver man pages.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} h-full antialiased`}
    >
      <body className="min-h-svh flex flex-col">
        <a href="#homepage-main" className="homepage-skip-link">
          Skip to main content
        </a>
        <Header />
        {children}
        <Footer />
        <Toaster position="top-center" theme="system" richColors />
      </body>
    </html>
  );
}
