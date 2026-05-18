import Link from "next/link";
import { Boxes, UploadCloud } from "lucide-react";

import { LiveHomeDashboard } from "@/components/live-home-dashboard";
import { PageHeader } from "@/components/page-header";
import { buttonStyles } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="Proposal asset command center"
        description="Browse reusable slides, track active pursuits, and assemble proposal shells from governed assets."
        actions={
          <>
            <Link href="/uploads" className={buttonStyles({ variant: "secondary" })}>
              <UploadCloud className="h-4 w-4" />
              Upload deck
            </Link>
            <Link href="/catalog" className={buttonStyles({ variant: "primary" })}>
              <Boxes className="h-4 w-4" />
              Browse catalog
            </Link>
          </>
        }
      />
      <div className="space-y-6 p-5 sm:p-6">
        <LiveHomeDashboard />
      </div>
    </div>
  );
}
