import type { Metadata } from "next";
import { ProgressProvider } from "@/components/ProgressProvider";
import { Shell } from "@/components/Shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Karamasow lesen",
  description: "Russisch lesen mit den Brüdern Karamasow",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>
        <ProgressProvider>
          <Shell>{children}</Shell>
        </ProgressProvider>
      </body>
    </html>
  );
}
