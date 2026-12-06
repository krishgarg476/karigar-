import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { fieldAction } from "@/app/actions/workspace";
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
import { fieldDetail } from "@/server/data/operations";
import { getLocale } from "@/server/i18n/preference";
import { getActor, getDatabase } from "@/server/runtime";

export default async function TaskPage({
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
  const data = await fieldDetail(await getDatabase(), actor.id, id);
  if (!data) notFound();
  const { task, visits, events, evidence } = data;
  const coordinator =
    actor.role === "coordinator" && task.state !== "completed";
  return (
    <WorkspaceFrame actor={actor} locale={locale} title={task.title}>
      <Feedback code={query.feedback} />
      <Panel title="Assignment">
        <p>
          <Status value={task.state} /> · Due {dateLabel(task.due_on)}
        </p>
        <p>
          <Link href={"/operations/makers/" + task.maker_slug}>
            {task.maker}
          </Link>{" "}
          · {task.coordinator}
        </p>
        <p>Next action · {task.next_action}</p>
        {task.case_id && (
          <Link href={"/cases/" + task.case_id}>Open related Help case</Link>
        )}
        {coordinator && (
          <form
            className="work-form"
            action={fieldAction.bind(null, id, "update")}
          >
            <Field label="Task status">
              <Select
                name="state"
                items={["in-progress", "completed", "escalated"]}
                value="in-progress"
              />
            </Field>
            <Field label="Evidence or next action">
              <textarea name="note" required maxLength={1200} />
            </Field>
            <button className="work-button">Record task progress</button>
          </form>
        )}
      </Panel>
      <Panel title="Field visits">
        {visits.map((visit) => (
          <Drawer
            key={visit.id}
            label={dateLabel(visit.planned_on) + " · " + visit.purpose}
          >
            <p>
              <Status value={visit.state} />
            </p>
            {visit.outcome && <p>{visit.outcome}</p>}
            {coordinator && visit.state === "planned" && (
              <form
                className="work-form"
                action={fieldAction.bind(null, id, "visit")}
              >
                <input type="hidden" name="visit" value={visit.id} />
                <Field label="Visit outcome">
                  <Select
                    name="state"
                    items={["completed", "missed"]}
                    value="completed"
                  />
                </Field>
                <Field label="Visit evidence or follow-up">
                  <textarea name="note" required maxLength={1200} />
                </Field>
                <button className="work-button">Record visit outcome</button>
              </form>
            )}
          </Drawer>
        ))}
        {coordinator && (
          <form
            className="work-form"
            action={fieldAction.bind(null, id, "plan")}
          >
            <Field label="Visit date">
              <input type="date" name="date" required />
            </Field>
            <Field label="Visit purpose">
              <textarea name="note" required maxLength={1200} />
            </Field>
            <button className="work-button">Schedule field visit</button>
          </form>
        )}
      </Panel>
      <Panel title="Activity timeline">
        <ol className="work-timeline">
          {events.map((e) => (
            <li key={e.id}>
              <strong>{e.kind}</strong>
              <p>{e.note}</p>
              <small>{dateLabel(e.created_at)}</small>
            </li>
          ))}
        </ol>
      </Panel>
      <Panel title="Field evidence">
        {evidence.map((asset) => (
          <figure key={asset.id}>
            <Image
              className="work-media"
              src={"/api/field-tasks/" + id + "/evidence/" + asset.id}
              width={220}
              height={150}
              alt={asset.caption}
              unoptimized
            />
            <figcaption>{asset.caption}</figcaption>
          </figure>
        ))}
        {actor.role === "coordinator" && (
          <form
            action={fieldAction.bind(null, id, "evidence")}
            className="work-form"
          >
            <Field label="Field evidence image">
              <input
                name="file"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                required
              />
            </Field>
            <Field label="Field evidence caption">
              <input name="caption" required maxLength={1200} />
            </Field>
            <button className="work-button">Attach field evidence</button>
          </form>
        )}
      </Panel>
    </WorkspaceFrame>
  );
}
