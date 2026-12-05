import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cover Desk",
  description: "Find cover for the imaging department when staff are out.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
