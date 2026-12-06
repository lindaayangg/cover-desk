import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cover Desk",
  description: "Find cover for the imaging department.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
