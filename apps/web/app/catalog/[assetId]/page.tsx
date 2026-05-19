import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { LiveAssetDetail } from "@/components/live-asset-detail";
import { PageHeader, pageContentClass } from "@/components/page-header";
import { buttonStyles } from "@/components/ui/button";

export default async function AssetDetailPage({
  params
}: {
  params: Promise<{ assetId: string }>;
}) {
  const { assetId } = await params;

  return (
    <div>
      <PageHeader
        eyebrow="Slide asset"
        title="Slide asset"
        description="Live catalog asset details and extracted metadata."
        actions={
          <Link href="/catalog" className={buttonStyles({ variant: "secondary", size: "sm" })}>
            <ArrowLeft className="h-3.5 w-3.5" />
            Catalog
          </Link>
        }
      />
      <div className={pageContentClass}>
        <LiveAssetDetail assetId={assetId} />
      </div>
    </div>
  );
}
