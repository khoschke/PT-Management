import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fitaz Gym | Complimentary PT Consultation",
  description: "Book your complimentary PT consultation at Fitaz Gym.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground">{children}</body>
    </html>
  );
}
