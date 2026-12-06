import { Workspace } from "@/components/account/workspace";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Workspace
      role="coordinator"
      current={(await params).section}
      searchParams={searchParams}
    />
  );
}
