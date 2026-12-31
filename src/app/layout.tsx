import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WaitWise EV — Coimbatore Charging Wait Estimator",
  description:
    "Estimated charging station wait times for electric scooter riders in Tamil Nadu. Simulated estimates, not live data.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-gray-900 antialiased">
        {children}
      </body>
    </html>
  );
}
