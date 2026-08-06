import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SaccoFlow | Lending Management",
  description: "A clear, reliable SACCO lending and member management system.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
