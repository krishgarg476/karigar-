import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { postOrderMessage } from "@/app/actions/workspace";
import {
  Feedback,
  Field,
  Panel,
  WorkspaceFrame,
  dateLabel,
} from "@/components/account/workspace-ui";
import { orderConversation } from "@/server/data/workspace-queries";
import { getLocale } from "@/server/i18n/preference";
import { getActor, getDatabase } from "@/server/runtime";

export default async function OrderThread({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ feedback?: string }>;
}) {
  const [{ id }, query, actor, locale] = await Promise.all([
    params,
    searchParams,
    getActor(),
    getLocale(),
  ]);
  if (!actor) redirect("/sign-in");
  const thread = await orderConversation(await getDatabase(), actor.id, id);
  if (!thread) notFound();
  return (
    <WorkspaceFrame actor={actor} locale={locale} title={thread.record.title}>
      <Feedback code={query.feedback} />
      <Panel title="Order conversation">
        <Link href={"/orders/" + id}>Open order record</Link>
        <ol className="work-timeline">
          {thread.messages.map((m) => (
            <li key={m.id}>
              <strong>{m.author}</strong>
              <p className="work-notes">{m.body}</p>
              <small>{dateLabel(m.created_at)}</small>
            </li>
          ))}
        </ol>
        {!thread.messages.length && (
          <p className="work-empty">There are no messages yet.</p>
        )}
        {actor.role !== "admin" && (
          <form className="work-form" action={postOrderMessage.bind(null, id)}>
            <Field label="Message">
              <textarea name="body" required maxLength={1200} />
            </Field>
            <button className="work-button">Send message</button>
          </form>
        )}
      </Panel>
    </WorkspaceFrame>
  );
}
