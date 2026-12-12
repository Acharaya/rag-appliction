import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RAG | Context-Aware Document Intelligence",
  description:
    "Full-stack AI Chatbot featuring token streaming, rolling memory context, Ollama local model switching, and multi-format document RAG.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased min-h-screen bg-[#FBF9F5] text-[#181D1A] dark:bg-[#101513] dark:text-[#F2EFE9]">
        {children}
      </body>
    </html>
  );
}
