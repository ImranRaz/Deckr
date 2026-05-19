import Link from "next/link";
import { Boxes, UploadCloud } from "lucide-react";

import { LiveHomeDashboard } from "@/components/live-home-dashboard";
import { PageHeader, pageContentClass } from "@/components/page-header";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function HomePage() {
  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="Proposal asset command center"
        description="Browse reusable slides, track active pursuits, and assemble proposal shells from governed assets."
        actions={
          <>
            <Link href="/uploads" className={buttonStyles({ variant: "secondary", size: "sm" })}>
              <UploadCloud className="h-3.5 w-3.5" />
              Upload deck
            </Link>
            <Link href="/catalog" className={buttonStyles({ variant: "primary", size: "sm" })}>
              <Boxes className="h-3.5 w-3.5" />
              Browse catalog
            </Link>
          </>
        }
      />
      <div className={cn("space-y-5", pageContentClass)}>
        <LiveHomeDashboard />
      </div>
    </div>
  );
}
