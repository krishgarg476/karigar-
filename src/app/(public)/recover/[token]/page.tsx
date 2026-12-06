import { notFound } from "next/navigation";
import { AccountPage } from "@/components/account/account-page";
import { isSecret } from "@/server/data/identity";

export default async function ResetPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!isSecret(token)) notFound();
  return <AccountPage page="reset" token={token} />;
}
