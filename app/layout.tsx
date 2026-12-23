import type { Metadata } from "next";
import "./globals.css";
import "@/src/styles/generate-studio.css";
import "@/src/styles/video-preview.css";
export const metadata: Metadata = {
  title: "Cliploom — Your creative workspace",
  description:
    "Find the moments that matter. Turn long videos into highlights and bring new stories to life with AI.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Apply the saved palette before the browser paints the server HTML. */}
        <script dangerouslySetInnerHTML={{ __html: `try {
          document.documentElement.classList.toggle("dark", localStorage.getItem("cliploom.theme") === "dark");
        } catch {}` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}



