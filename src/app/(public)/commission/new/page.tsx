import { PendingPurchase } from "@/components/public/pending-purchase";
import { param, type QueryProps } from "@/lib/discovery";

export default async function Commission({ searchParams }: QueryProps) {
  const query = await searchParams;
  return (
    <PendingPurchase
      intent="commission"
      slug={param(query, "listing") || undefined}
      makerSlug={param(query, "maker")}
    />
  );
}
