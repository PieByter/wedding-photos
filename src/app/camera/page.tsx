import type { Metadata } from "next";
import CaptureFlow from "@/components/CaptureFlow";
import { storageMode } from "@/lib/env";

export const metadata: Metadata = {
  title: "Ambil Foto",
};

export default function CameraPage() {
  return <CaptureFlow localMode={storageMode() === "local"} />;
}
