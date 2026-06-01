import { Suspense } from "react";
import { Database, KeyRound, ListTree, ServerCog } from "lucide-react";

import { AdminMetadataEditor } from "@/components/admin-metadata-editor";
import { AdminTemplateManager } from "@/components/admin-template-manager";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";

const archetypes = [
  "Guidewire Cloud Migration",
  "Core Implementation",
  "Product Rationalization",
  "Operating Model",
  "Strategy Advisory",
  "Managed Services"
];

const taxonomyCategories = [
  "Title slide",
  "Executive summary",
  "Win theme",
  "Delivery plan",
  "Credentials",
  "Operating model",
  "Solution architecture",
  "Commercials",
  "Assumptions",
  "Section divider",
  "Closing / legal"
];

const services = [
  ["Asset ingestion", "Ready"],
  ["Metadata provider", "Mock"],
  ["Semantic embeddings", "Prepared"],
  ["PPTX composition", "Scaffolded"]
];

export default function AdminPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Platform configuration"
        description="Review uploaded content as files first, then correct metadata for the slides extracted under each file."
      />
      <div className="space-y-6">
        <section className="border-b border-border px-4 py-5 sm:px-5">
          <div className="flex items-center gap-2 mb-4">
            <KeyRound className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">Brand templates</h2>
          </div>
          <p className="mb-4 text-sm text-muted-foreground">
            Upload PwC brand templates (.potx / .pptx) used by the &ldquo;Export as New&rdquo; feature. One active template per role.
          </p>
          <AdminTemplateManager />
        </section>
        <Suspense
          fallback={
            <div className="border-y border-border px-5 py-12 text-sm text-muted-foreground">Loading metadata editor...</div>
          }
        >
          <AdminMetadataEditor />
        </Suspense>
        <div className="grid gap-6 border-t border-border px-4 py-4 sm:px-5 sm:py-5 xl:grid-cols-3">
          <section>
            <div className="flex items-center gap-2">
              <ListTree className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold">Taxonomy</h2>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {taxonomyCategories.map((category) => (
                <Badge key={category}>{category}</Badge>
              ))}
            </div>
          </section>
          <section>
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold">Proposal archetypes</h2>
            </div>
            <div className="mt-4 space-y-2">
              {archetypes.map((archetype) => (
                <div key={archetype} className="border-b border-border py-2 text-sm">
                  {archetype}
                </div>
              ))}
            </div>
          </section>
          <section>
            <div className="flex items-center gap-2">
              <ServerCog className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold">Services</h2>
            </div>
            <div className="mt-4 space-y-3">
              {services.map(([name, status]) => (
                <div key={name} className="flex items-center justify-between border-b border-border py-2">
                  <span className="text-sm">{name}</span>
                  <Badge tone={status === "Ready" ? "green" : "blue"}>{status}</Badge>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
