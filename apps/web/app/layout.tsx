import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Toaster } from "sonner";

import { AppShell } from "@/components/app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "DECKR",
  description: "Proposal asset catalog and PowerPoint composition workspace",
  icons: {
    icon: [{ url: "/brand/deckr-D.png", type: "image/png" }],
    shortcut: [{ url: "/brand/deckr-D.png", type: "image/png" }],
    apple: [{ url: "/brand/deckr-D.png", type: "image/png" }]
  }
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
        <Toaster position="bottom-right" richColors closeButton />
      </body>
    </html>
  );
}

