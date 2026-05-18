import Link from "next/link";
import { ArrowLeft, Presentation } from "lucide-react";

import { LivePursuitDetail } from "@/components/live-pursuit-detail";
import { PageHeader } from "@/components/page-header";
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
            <Link href="/pursuits" className={buttonStyles({ variant: "secondary" })}>
              <ArrowLeft className="h-4 w-4" />
              Pursuits
            </Link>
            <button className={buttonStyles({ variant: "primary" })}>
              <Presentation className="h-4 w-4" />
              Generate shell
            </button>
          </>
        }
      />
      <div className="p-5 sm:p-6">
        <LivePursuitDetail pursuitId={pursuitId} />
      </div>
    </div>
  );
}
