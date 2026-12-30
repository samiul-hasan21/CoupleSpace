import "./globals.css";
import "./together.css";
import "./moments.css";
import "./partner.css";
export const metadata = {
  title: "CoupleSpace",
  description: "Your private journal for two.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/favicon.svg", apple: "/small.png" },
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
