import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SaccoFlow | SACCO Core Operations",
  description: "Secure member, savings, lending and repayment operations for modern SACCOs.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
