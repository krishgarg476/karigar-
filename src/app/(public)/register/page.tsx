import {
  AccountPage,
  type AccountQuery,
} from "@/components/account/account-page";

export default async function Page({
  searchParams,
}: {
  searchParams: AccountQuery;
}) {
  return <AccountPage page="register" status={(await searchParams).status} />;
}
