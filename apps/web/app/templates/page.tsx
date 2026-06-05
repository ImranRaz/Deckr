import { PageHeader, pageContentClass } from "@/components/page-header";
import { AdminTemplateManager } from "@/components/admin-template-manager";

export default function TemplatesPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Templates"
        title="Brand templates"
        description="Upload and manage PwC brand templates used by the Export as New feature. One active template per role."
      />
      <div className={pageContentClass}>
        <AdminTemplateManager />
      </div>
    </div>
  );
}
