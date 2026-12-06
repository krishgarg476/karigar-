import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { caseAction } from "@/app/actions/workspace";
import { TaskAssignForm } from "@/components/account/workspace";
import {
  Drawer,
  Feedback,
  Field,
  Panel,
  Select,
  Status,
  WorkspaceFrame,
  dateLabel,
} from "@/components/account/workspace-ui";
import { caseDetail, caseStates, priorities } from "@/server/data/operations";
import { staffDirectory } from "@/server/data/workspace-queries";
import { getLocale } from "@/server/i18n/preference";
import { getActor, getDatabase } from "@/server/runtime";

export default async function HelpCase({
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
  const db = await getDatabase(),
    data = await caseDetail(db, actor.id, id);
  if (!data) notFound();
  const { item, events, evidence } = data;
  const admin = item.access === "admin";
  const staff = admin ? await staffDirectory(db, actor.id) : [];
  const internal = admin || item.access === "coordinator";
  return (
    <WorkspaceFrame
      actor={actor}
      locale={locale}
      title={"Help case · " + id.slice(0, 8).toUpperCase()}
    >
      <Feedback code={query.feedback} />
      <Panel title="Request and ownership">
        <p>
          <Status value={item.status} /> <Status value={item.priority} /> ·{" "}
          {item.category}
        </p>
        <p className="work-notes">{item.reason}</p>
        <p>
          Owner · {item.owner ?? "Unassigned"} · Due {dateLabel(item.due_at)}
        </p>
        <p>Next action · {item.next_action}</p>
        {item.resolution && <p>Resolution · {item.resolution}</p>}
        {item.order_id && (
          <Link href={"/orders/" + item.order_id}>Open related order</Link>
        )}
        {item.project_id && (
          <Link href={"/commissions/" + item.project_id}>
            Open related commission
          </Link>
        )}
      </Panel>
      {admin && (
        <Panel title="Case management">
          <form
            action={caseAction.bind(null, id, "update")}
            className="work-form"
          >
            <div className="work-grid">
              <Field label="Case owner">
                <Select
                  name="owner"
                  value={item.owner_id ?? actor.id}
                  items={staff
                    .filter((p) => p.role === "admin" && !p.disabled)
                    .map((p) => [p.id, p.name] as const)}
                />
              </Field>
              <Field label="Priority">
                <Select
                  name="priority"
                  value={item.priority}
                  items={priorities}
                />
              </Field>
              <Field label="Case status">
                <Select name="status" value={item.status} items={caseStates} />
              </Field>
              <Field label="Due on">
                <input
                  name="due"
                  type="date"
                  defaultValue={item.due_at ? dateLabel(item.due_at) : ""}
                />
              </Field>
            </div>
            <Field label="Next action">
              <textarea
                name="next"
                defaultValue={item.next_action}
                required
                maxLength={1200}
              />
            </Field>
            <Field label="Resolution">
              <textarea
                name="resolution"
                defaultValue={item.resolution ?? ""}
                maxLength={1200}
              />
            </Field>
            <button className="work-button">Save case status</button>
          </form>
          {item.maker_slug && item.status !== "resolved" && (
            <Drawer label="Route a field task">
              <TaskAssignForm
                caseId={id}
                maker={item.maker_slug}
                makers={[]}
                coordinators={staff
                  .filter((p) => p.role === "coordinator" && !p.disabled)
                  .map((p) => [p.id, p.name] as const)}
              />
            </Drawer>
          )}
        </Panel>
      )}
      <div className="work-grid">
        <Panel title="Case timeline">
          <ol className="work-timeline">
            {events.map((e) => (
              <li key={e.id}>
                <strong>
                  {e.action}
                  {e.internal ? " · Staff only" : ""}
                </strong>
                <p className="work-notes">{e.note}</p>
                <small>{dateLabel(e.created_at)}</small>
              </li>
            ))}
          </ol>
          {item.status !== "resolved" && (
            <form
              action={caseAction.bind(null, id, "note")}
              className="work-form"
            >
              <Field label="Case update">
                <textarea name="note" maxLength={1200} required />
              </Field>
              {internal && (
                <label>
                  <input type="checkbox" name="internal" /> Staff only
                </label>
              )}
              <button className="work-button">Post case update</button>
            </form>
          )}
        </Panel>
        <Panel title="Evidence">
          {evidence.map((e) => (
            <figure key={e.id}>
              <Image
                className="work-media"
                src={"/api/cases/" + id + "/evidence/" + e.id}
                alt={e.caption}
                width={220}
                height={150}
                unoptimized
              />
              <figcaption>
                {e.caption}
                {e.internal ? " · Staff only" : ""}
              </figcaption>
            </figure>
          ))}
          {item.status !== "resolved" && (
            <form
              action={caseAction.bind(null, id, "evidence")}
              className="work-form"
            >
              <Field label="Evidence image">
                <input
                  name="file"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  required
                />
              </Field>
              <Field label="Evidence caption">
                <input name="caption" maxLength={1200} required />
              </Field>
              {internal && (
                <label>
                  <input type="checkbox" name="internal" /> Staff only
                </label>
              )}
              <button className="work-button">Attach evidence</button>
            </form>
          )}
        </Panel>
      </div>
    </WorkspaceFrame>
  );
}
