import { LiveGovernanceTable } from "@/components/live-governance-table";
import { PageHeader, pageContentClass } from "@/components/page-header";

export default function GovernancePage() {
  return (
    <div>
      <PageHeader
        eyebrow="Governance"
        title="Slide approval queue"
        description="Review asset status, editability, restrictions, and reuse before proposal composition."
      />
      <div className={pageContentClass}>
        <LiveGovernanceTable />
      </div>
    </div>
  );
}
