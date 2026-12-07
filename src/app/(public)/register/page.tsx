import {
  AccountPage,
  type AccountQuery,
} from "@/components/account/account-page";

export default async function Page({
  searchParams,
}: {
  searchParams: AccountQuery;
}) {
  const { status, next } = await searchParams;
  return <AccountPage page="register" status={status} returnTo={next} />;
}
