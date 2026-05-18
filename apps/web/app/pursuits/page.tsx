import { Plus } from "lucide-react";

import { LivePursuitsWorkspace } from "@/components/live-pursuits-workspace";
import { PageHeader } from "@/components/page-header";
import { buttonStyles } from "@/components/ui/button";

export default function PursuitsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Pursuits"
        title="Pursuit workspaces"
        description="Analyze RFP packages, generate clarification questions, and structure proposal storyboards."
        actions={
          <button className={buttonStyles({ variant: "primary" })}>
            <Plus className="h-4 w-4" />
            New pursuit
          </button>
        }
      />
      <div className="p-5 sm:p-6">
        <LivePursuitsWorkspace />
      </div>
    </div>
  );
}
