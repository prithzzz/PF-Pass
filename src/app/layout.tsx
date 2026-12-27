import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { VerificationProvider } from "@/components/verification/VerificationProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PF Pass – EPF Claim Pre-Checker",
  description:
    "AI-powered preliminary EPF claim document verification assistant.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <VerificationProvider>{children}</VerificationProvider>
      </body>
    </html>
  );
}
