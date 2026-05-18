import { LiveGovernanceTable } from "@/components/live-governance-table";
import { PageHeader } from "@/components/page-header";

export default function GovernancePage() {
  return (
    <div>
      <PageHeader
        eyebrow="Governance"
        title="Slide approval queue"
        description="Review asset status, editability, restrictions, and reuse before proposal composition."
      />
      <div className="p-5 sm:p-6">
        <LiveGovernanceTable />
      </div>
    </div>
  );
}
