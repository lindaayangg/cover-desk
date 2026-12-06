import type { Metadata, Viewport } from "next";
import { Source_Sans_3 } from "next/font/google";
import "./globals.css";

const sans = Source_Sans_3({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Cover Desk",
  description:
    "Find and approve cover for the imaging department when staff are out.",
};

export const viewport: Viewport = { themeColor: "#0e7c7b" };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={sans.variable}>
      {/* Browser extensions add attributes to body before React loads. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
