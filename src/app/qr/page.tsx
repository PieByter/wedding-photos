import type { Metadata } from "next";
import QrStudio from "@/components/QrStudio";

export const metadata: Metadata = {
  title: "QR untuk Tamu",
};

export default function QrPage() {
  return <QrStudio />;
}
