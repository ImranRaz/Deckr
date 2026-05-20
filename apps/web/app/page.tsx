import { LiveHomeDashboard } from "@/components/live-home-dashboard";
import { PageHeader, pageContentClass } from "@/components/page-header";
import { cn } from "@/lib/utils";

export default function HomePage() {
  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="Proposal asset command center"
        description="Browse reusable slides, track active pursuits, and assemble proposal shells from governed assets."
      />
      <div className={cn("space-y-5", pageContentClass)}>
        <LiveHomeDashboard />
      </div>
    </div>
  );
}
