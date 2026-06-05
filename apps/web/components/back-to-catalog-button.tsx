"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { buttonStyles } from "@/components/ui/button";

export function BackToCatalogButton() {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => router.back()}
      className={buttonStyles({ variant: "secondary", size: "sm" })}
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      Catalog
    </button>
  );
}
