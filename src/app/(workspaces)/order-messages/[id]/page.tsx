import { notFound, redirect } from "next/navigation";
import { OrderChat } from "@/components/account/order-chat";
import { WorkspaceFrame } from "@/components/account/workspace-ui";
import { orderConversation } from "@/server/data/order-communication";
import { communicationProviderSettings } from "@/server/data/inference-provider";
import { workspacePaths } from "@/server/data/identity";
import { getLocale } from "@/server/i18n/preference";
import { getActor, getDatabase } from "@/server/runtime";

export default async function OrderThread({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, actor, locale] = await Promise.all([
    params,
    getActor(),
    getLocale(),
  ]);
  if (!actor) redirect("/sign-in");
  const thread = await orderConversation(await getDatabase(), actor.id, id);
  if (!thread) notFound();
  return (
    <WorkspaceFrame
      actor={actor}
      locale={locale}
      title={locale === "hi" ? "संदेश" : "Messages"}
    >
      <OrderChat
        initial={thread}
        inbox={workspacePaths[actor.role] + "/messages"}
        providerProcessing={Boolean(communicationProviderSettings())}
        locale={locale}
      />
    </WorkspaceFrame>
  );
}
