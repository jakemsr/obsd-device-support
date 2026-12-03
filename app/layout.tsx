import type { Metadata } from "next";
import localFont from 'next/font/local';
import "@/app/globals.css";
import { Toaster } from "sonner";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";


const customFont = localFont({
  src: '../public/fonts/Geist-VariableFont_wght.ttf',
  variable: '--font-custom',
  display: 'swap',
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
      className={`${customFont.variable} h-full antialiased`}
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
