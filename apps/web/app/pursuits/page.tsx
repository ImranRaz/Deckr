import { Plus } from "lucide-react";

import { LivePursuitsWorkspace } from "@/components/live-pursuits-workspace";
import { PageHeader, pageContentClass } from "@/components/page-header";
import { buttonStyles } from "@/components/ui/button";

export default function PursuitsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Pursuits"
        title="Pursuit workspaces"
        description="Analyze RFP packages, generate clarification questions, and structure proposal storyboards."
        actions={
          <button className={buttonStyles({ variant: "primary", size: "sm" })}>
            <Plus className="h-3.5 w-3.5" />
            New pursuit
          </button>
        }
      />
      <div className={pageContentClass}>
        <LivePursuitsWorkspace />
      </div>
    </div>
  );
}
