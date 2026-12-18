import type { Metadata } from "next";
import { Contador } from "@/components/contador/contador";
export const metadata: Metadata = {
  title: "Contador",
};
export default function ContadorPage() {
  return (
    <div className="fade-in">
      <Contador />
    </div>
  );
}
