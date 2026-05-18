import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { LiveAssetDetail } from "@/components/live-asset-detail";
import { PageHeader } from "@/components/page-header";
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
          <Link href="/catalog" className={buttonStyles({ variant: "secondary" })}>
            <ArrowLeft className="h-4 w-4" />
            Catalog
          </Link>
        }
      />
      <div className="p-5 sm:p-6">
        <LiveAssetDetail assetId={assetId} />
      </div>
    </div>
  );
}
