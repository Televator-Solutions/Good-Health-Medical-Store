import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Good Health Medical Store | Your Trusted Pharmacy, Available 24/7",
    template: "%s | Good Health Medical Store",
  },
  description:
    "Good Health Medical Store — Licensed 24/7 retail pharmacy with verified Form 20 & Form 21 drug licences, registered D.Pharm pharmacist, and live medicine stock availability.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-white text-[#0B2545]">
        {children}
      </body>
    </html>
  );
}
