import Link from "next/link";
import { ArrowLeft, Presentation } from "lucide-react";

import { LivePursuitDetail } from "@/components/live-pursuit-detail";
import { PageHeader, pageContentClass } from "@/components/page-header";
import { buttonStyles } from "@/components/ui/button";

export default async function PursuitDetailPage({
  params
}: {
  params: Promise<{ pursuitId: string }>;
}) {
  const { pursuitId } = await params;

  return (
    <div>
      <PageHeader
        eyebrow="Pursuit workspace"
        title="Pursuit workspace"
        description="Live pursuit details and RFP workflow scaffolding."
        actions={
          <>
            <Link href="/pursuits" className={buttonStyles({ variant: "secondary", size: "sm" })}>
              <ArrowLeft className="h-3.5 w-3.5" />
              Pursuits
            </Link>
            <button className={buttonStyles({ variant: "primary", size: "sm" })}>
              <Presentation className="h-3.5 w-3.5" />
              Generate shell
            </button>
          </>
        }
      />
      <div className={pageContentClass}>
        <LivePursuitDetail pursuitId={pursuitId} />
      </div>
    </div>
  );
}
