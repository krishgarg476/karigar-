import { PendingPurchase } from "@/components/public/pending-purchase";

export default async function Purchase({
  params,
}: {
  params: Promise<{ slug: string; intent: string }>;
}) {
  const { slug, intent } = await params;
  return <PendingPurchase slug={slug} intent={intent} />;
}
