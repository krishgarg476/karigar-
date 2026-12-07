import { ConversationInbox } from "./conversation-inbox";
import { messagingInbox } from "@/server/data/messaging-inbox";
import { messageLanguages } from "@/lib/message-language";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  fieldAction,
  helpIntake,
  markInbox,
  outreachAction,
  savePiece,
  saveQueueNote,
  saveWorkspaceSettings,
} from "@/app/actions/workspace";
import { recordSlots } from "@/app/actions/commerce";
import { statusLabel } from "@/components/commerce/status";
import { orderList, makerCommitments } from "@/server/data/commerce";
import { commissionList } from "@/server/data/commissions";
import { allListings, makerDirectory } from "@/server/data/maker-operations";
import {
  caseCategories,
  supportQueue,
  taskQueue,
} from "@/server/data/operations";
import {
  accountSettings,
  contributions,
  fieldActivity,
  financeOverview,
  notificationInbox,
  operationalTrend,
  outreach,
  overdue,
  queueNote,
  savedRecords,
  staffDirectory,
  visitQueue,
  unreadCount,
} from "@/server/data/workspace-queries";
import { workspacePaths, type Role } from "@/server/data/identity";
import { getLocale } from "@/server/i18n/preference";
import { getActor, getDatabase } from "@/server/runtime";
import {
  Drawer,
  Feedback,
  Field,
  Filter,
  Metrics,
  Panel,
  Select,
  Status,
  Table,
  WorkspaceFrame,
  amount,
  dateLabel,
  workspaceSections,
  workspaceTitle,
} from "./workspace-ui";

const targetPaths: Record<string, string> = {
  order: "/orders/",
  commission: "/commissions/",
  case: "/cases/",
  task: "/field-tasks/",
  maker: "/operations/makers/",
};

export function TaskAssignForm({
  makers,
  coordinators,
  caseId = "",
  maker = "",
}: {
  makers: readonly (readonly [string, string])[];
  coordinators: readonly (readonly [string, string])[];
  caseId?: string;
  maker?: string;
}) {
  return (
    <form action={fieldAction.bind(null, maker, "task")} className="work-form">
      <input type="hidden" name="caseId" value={caseId} />
      {!maker && (
        <Field label="Artisan">
          <Select name="maker" items={makers} />
        </Field>
      )}
      <Field label="Coordinator">
        <Select name="coordinator" items={coordinators} />
      </Field>
      <Field label="Task title">
        <input name="title" required maxLength={120} />
      </Field>
      <Field label="Next action">
        <textarea name="next" required maxLength={1200} />
      </Field>
      <Field label="Due on">
        <input type="date" name="due" required />
      </Field>
      <button className="work-button">Assign field task</button>
    </form>
  );
}

export async function Workspace({
  role,
  current = "",
  searchParams,
}: {
  role: Role;
  current?: string;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [actor, locale, query] = await Promise.all([
    getActor(),
    getLocale(),
    searchParams,
  ]);
  if (!actor) redirect("/sign-in");
  if (actor.role !== role) notFound();
  const root = workspacePaths[role];
  const path = current ? root + "/" + current : root;
  const q = typeof query?.q === "string" ? query.q.trim().slice(0, 80) : "";
  const feedback =
    typeof query?.feedback === "string" ? query.feedback : undefined;
  const title =
    workspaceSections[role].find(([key]) => key === current)?.[1] ??
    (
      {
        notifications: "Notifications",
        search: "Operational search",
      } as Record<string, string>
    )[current];
  if ((current && !title) || (current === "search" && role !== "admin"))
    notFound();
  const db = await getDatabase();
  const admin = role === "admin";
  const studio = role === "artisan";
  const coordinator = role === "coordinator";
  const overview = !current || current === "reports-analytics";
  const search = current === "search";
  const [
    orders,
    commissions,
    makers,
    cases,
    tasks,
    listings,
    staff,
    notifications,
  ] = await Promise.all([
    !coordinator &&
    (overview ||
      search ||
      ["orders", "orders-requests", "messages", "help"].includes(current))
      ? orderList(db, actor.id)
      : [],
    overview ||
    search ||
    ["commissions", "messages", "visual-brief-delivery", "help"].includes(
      current,
    )
      ? commissionList(db, actor.id)
      : [],
    overview ||
    search ||
    [
      "artwork",
      "stories",
      "availability-pricing",
      "assigned-artisans",
      "onboarding",
      "artisans",
      "coordinator-management",
    ].includes(current)
      ? makerDirectory(db, actor.id)
      : [],
    overview || ["help", "support-disputes"].includes(current)
      ? supportQueue(db, actor.id)
      : [],
    overview || ["tasks", "coordinator-management"].includes(current)
      ? taskQueue(db, actor.id)
      : [],
    search ||
    ["maker-listings", "artwork", "availability-pricing"].includes(current)
      ? allListings(db, actor.id)
      : [],
    admin && (search || ["buyers", "coordinator-management"].includes(current))
      ? staffDirectory(db, actor.id)
      : [],
    overview || current === "notifications"
      ? notificationInbox(db, actor.id)
      : [],
  ]);
  const myMaker = makers[0];
  const orderRows = orders.map((o) => ({
    key: o.id,
    search: [o.title, o.kind, o.state, o.id, statusLabel(locale, o.state)].join(
      " ",
    ),
    values: [
      <Link key="record" href={"/orders/" + o.id}>
        {o.title}
        <span className="sr-only"> · {statusLabel(locale, o.state)}</span>
      </Link>,
      <Status key="type" value={o.kind} />,
      <Status key="state" value={statusLabel(locale, o.state)} />,
      dateLabel(o.created_at),
    ],
  }));
  const projectRows = commissions.map((p) => ({
    key: p.id,
    search: [p.brief.object, p.maker, p.status, p.id].join(" "),
    values: [
      <Link key="record" href={"/commissions/" + p.id}>
        {p.brief.object}
      </Link>,
      p.maker,
      <Status key="state" value={coordinator ? p.delivery_state : p.status} />,
      p.route,
    ],
  }));
  const makerRows = makers.map((m) => ({
    key: m.slug,
    search: [m.name, m.region, m.stage, m.slug].join(" "),
    values: [
      <Link key="record" href={"/operations/makers/" + m.slug}>
        {m.name}
      </Link>,
      m.region,
      <Status key="stage" value={m.stage ?? "New"} />,
      m.selling ? "Partner" : "Story / outreach",
    ],
  }));
  const caseRows = cases.map((c) => ({
    key: c.id,
    search: [c.reason, c.category, c.priority, c.status, c.owner, c.id].join(
      " ",
    ),
    values: [
      <Link key="record" href={"/cases/" + c.id}>
        {c.category} · {c.reason.slice(0, 72)}
      </Link>,
      c.owner ?? "Unassigned",
      <Status key="priority" value={c.priority} />,
      <Status key="state" value={c.status} />,
      dateLabel(c.due_at),
    ],
  }));
  const taskRows = tasks.map((t) => ({
    key: t.id,
    search: [t.title, t.maker, t.coordinator, t.state].join(" "),
    values: [
      <Link key="record" href={"/field-tasks/" + t.id}>
        {t.title}
      </Link>,
      t.maker,
      t.coordinator,
      <Status key="state" value={t.state} />,
      dateLabel(t.due_on),
      t.next_action,
    ],
  }));
  const listingRows = listings.map((l) => ({
    key: l.slug,
    search: [
      l.title,
      l.slug,
      l.maker,
      l.type,
      l.published ? "published" : "paused",
    ].join(" "),
    values: [
      <Link
        key="record"
        href={"/operations/makers/" + l.maker_slug + "#listing-" + l.slug}
      >
        {l.title}
      </Link>,
      l.maker,
      l.type,
      amount(l.price_minor),
      <Status key="state" value={l.published ? "published" : "paused"} />,
      <Drawer key="terms" label={"Terms · v" + l.version}>
        <p>{l.terms}</p>
        {l.stock !== null && (
          <p>{l.stock ? "Available stock" : "Stock unavailable"}</p>
        )}
      </Drawer>,
    ],
  }));
  const buyerRows = staff
    .filter((person) => person.role === "buyer")
    .map((person) => ({
      key: person.id,
      search: [person.name, person.email, person.id].join(" "),
      values: [
        <Link key="record" href={"/admin/buyers?record=" + person.id}>
          {person.name}
        </Link>,
        person.email,
        <Status key="state" value={person.disabled ? "disabled" : "active"} />,
      ],
    }));
  const makerOptions = makers.map((m) => [m.slug, m.name] as const);
  const coordinatorOptions = staff
    .filter((p) => p.role === "coordinator" && !p.disabled)
    .map((p) => [p.id, p.name] as const);
  const notificationRows = notifications.map((n) => ({
    key: n.id,
    values: [
      <Link
        key="record"
        href={
          (actor.role === "buyer" || actor.role === "artisan") &&
          n.entity === "order" &&
          [
            "message",
            "Translation concern",
            "Message wording confirmed",
          ].includes(n.kind)
            ? "/order-messages/" + n.target
            : targetPaths[n.entity] + n.target
        }
      >
        {n.kind}
      </Link>,
      n.entity,
      <Status key="read" value={n.read_at ? "read" : "unread"} />,
      dateLabel(n.created_at),
    ],
  }));
  let content;

  if (overview) {
    const finance =
      admin || studio ? await financeOverview(db, actor.id) : null;
    const note = admin ? await queueNote(db, actor.id) : null;
    const activeOrders = orders.filter(
      (o) =>
        !["delivered", "rejected", "released", "expired"].includes(o.state),
    ).length;
    const activeProjects = commissions.filter(
      (p) =>
        !["delivered", "declined", "withdrawn", "draft"].includes(p.status),
    ).length;
    const openCases = cases.filter((c) => c.status !== "resolved").length;
    const openTasks = tasks.filter((t) => t.state !== "completed").length;
    const pendingOrders = orders.filter((o) =>
      studio
        ? o.state === "pending"
        : role === "buyer" && ["held", "invited"].includes(o.state),
    ).length;
    const unread = await unreadCount(db, actor.id);
    const items = (
      coordinator
        ? [
            ["Assigned artisans", makers.length, root + "/assigned-artisans"],
            ["Open tasks", openTasks, root + "/tasks"],
            [
              "Overdue tasks",
              tasks.filter((t) => overdue(t.due_on, t.state)).length,
              root + "/tasks",
            ],
            [
              "Visual briefs",
              commissions.length,
              root + "/visual-brief-delivery",
            ],
          ]
        : [
            [
              "Active orders",
              activeOrders,
              root + (studio ? "/orders-requests" : "/orders"),
            ],
            ["Active commissions", activeProjects, root + "/commissions"],
            [
              "Open Help cases",
              openCases,
              root + (admin ? "/support-disputes" : "/help"),
            ],
            ["Unread notifications", unread, root + "/notifications"],
          ]
    ) as [string, number, string][];
    content = (
      <>
        {note && <p className="work-feedback">{note}</p>}
        <Metrics items={items} />
        {(studio || role === "buyer") && pendingOrders > 0 && (
          <p className="work-feedback">
            <Link href={root + (studio ? "/orders-requests" : "/orders")}>
              {pendingOrders}{" "}
              {pendingOrders === 1 ? "order needs" : "orders need"} your
              response
            </Link>
          </p>
        )}
        {current === "reports-analytics" && (
          <Panel title="Intake over the past seven days">
            <Table
              columns={[
                "Day",
                "Orders",
                "Commission briefs",
                "Help cases",
                "Field tasks",
              ]}
              rows={(await operationalTrend(db, actor.id)).map((d) => ({
                key: d.day,
                values: [
                  d.day,
                  d.orders,
                  d.commissions,
                  d.cases,
                  d.field_tasks,
                ],
              }))}
            />
          </Panel>
        )}
        {current === "reports-analytics" && (
          <Panel title="Status distribution">
            <Metrics
              items={[
                [
                  "Delivered orders",
                  orders.filter((o) => o.state === "delivered").length,
                ],
                ["Resolved cases", cases.length - openCases],
                [
                  "Overdue Help cases",
                  cases.filter((c) => overdue(c.due_at, c.status)).length,
                ],
                ["Completed field tasks", tasks.length - openTasks],
                [
                  "Simulation exceptions",
                  finance?.transactions.filter((t) =>
                    /fail|declin|reject/i.test(t.outcome),
                  ).length ?? 0,
                ],
              ]}
            />
          </Panel>
        )}
        {finance && (
          <Panel title="Recorded simulated payouts">
            <Metrics
              items={[
                [
                  "Order payouts",
                  amount(
                    finance.payouts.reduce(
                      (sum, row) => sum + row.amount_minor,
                      0,
                    ),
                  ),
                  root + (studio ? "/earnings-payouts" : "/payments-payouts"),
                ],
                [
                  "Commission materials advances",
                  amount(
                    finance.materials.reduce(
                      (sum, row) => sum + row.advance,
                      0,
                    ),
                  ),
                ],
              ]}
            />
          </Panel>
        )}
        {!coordinator && (
          <Panel title="Recent orders" id="commerce-orders">
            <Table
              columns={["Order", "Type", "Status", "Opened"]}
              rows={orderRows.slice(0, 8)}
            />
          </Panel>
        )}
        <Panel
          title={coordinator ? "Visual brief projects" : "Recent commissions"}
          id="workspace-commissions"
        >
          <Table
            columns={["Project", "Artisan", "Status", "Route"]}
            rows={projectRows.slice(0, 8)}
          />
        </Panel>
        {coordinator && (
          <Panel title="Field priorities">
            <Table
              columns={[
                "Task",
                "Artisan",
                "Coordinator",
                "Status",
                "Due",
                "Next action",
              ]}
              rows={taskRows.slice(0, 8)}
            />
          </Panel>
        )}
        {role === "buyer" ? (
          <Panel title="Your contributions">
            <ul>
              {(await contributions(db, actor.id)).map((s) => (
                <li key={s.slug}>
                  <Link href={"/explore/" + s.slug}>{s.title}</Link>
                </li>
              ))}
            </ul>
          </Panel>
        ) : (
          <Panel title="Makers in your scope">
            <Table
              columns={["Artisan", "Region", "Onboarding", "Selling"]}
              rows={makerRows}
            />
          </Panel>
        )}
        <Panel title="Recent activity">
          <Table
            columns={["Update", "Record", "Status", "Date"]}
            rows={notificationRows.slice(0, 6)}
          />
        </Panel>
      </>
    );
  } else if (current === "notifications") {
    content = (
      <Panel>
        <form action={markInbox}>
          <button className="work-quiet">Mark all as read</button>
        </form>
        <Table
          columns={["Update", "Record", "Status", "Date"]}
          rows={notificationRows}
        />
      </Panel>
    );
  } else if (current === "orders" || current === "orders-requests") {
    content = (
      <Panel id="commerce-orders">
        <Filter query={q} action={path} />
        <Table
          columns={["Order", "Type", "Status", "Opened"]}
          rows={orderRows}
          query={q}
        />
      </Panel>
    );
  } else if (current === "commissions" || current === "visual-brief-delivery") {
    content = (
      <Panel id="workspace-commissions">
        <Filter query={q} action={path} />
        <Table
          columns={["Project", "Artisan", "Status", "Route"]}
          rows={projectRows}
          query={q}
        />
      </Panel>
    );
  } else if (current === "messages") {
    content = admin ? (
      <Panel title="Communication oversight">
        <p>
          Order and project status, delivery events and assigned Help cases
          appear in their operational records. Conversation text and recordings
          are private to participants.
        </p>
        <Table
          columns={["Project", "Artisan", "Status", "Route"]}
          rows={projectRows}
        />
      </Panel>
    ) : (
      <ConversationInbox
        threads={await messagingInbox(db, actor.id)}
        path={path}
        query={q}
        filter={typeof query?.thread === "string" ? query.thread : ""}
      />
    );
  } else if (current === "saved") {
    content = (
      <Panel>
        <Table
          columns={["Saved item", "Type", "Action"]}
          rows={(await savedRecords(db, actor.id)).map((item) => ({
            key: item.kind + item.slug,
            values: [
              <Link
                key="saved"
                href={
                  (item.kind === "Story" ? "/explore/" : "/shop/") + item.slug
                }
              >
                {item.title}
              </Link>,
              item.kind,
              item.kind === "Artwork" ? (
                <form
                  key="remove"
                  action={savePiece.bind(null, item.slug, false, path)}
                >
                  <button className="work-quiet">Remove</button>
                </form>
              ) : (
                <Link key="manage" href={"/explore/" + item.slug}>
                  Manage on story
                </Link>
              ),
            ],
          }))}
        />
      </Panel>
    );
  } else if (current === "contributions") {
    content = (
      <Panel>
        <Link className="work-button" href="/explore/contribute">
          Contribute a story
        </Link>
        <Table
          columns={["Story", "Status", "Date"]}
          rows={(await contributions(db, actor.id)).map((s) => ({
            key: s.slug,
            values: [
              s.published ? (
                <Link key="story" href={"/explore/" + s.slug}>
                  {s.title}
                </Link>
              ) : (
                s.title
              ),
              <Status
                key="state"
                value={s.published ? "published" : "draft"}
              />,
              dateLabel(s.created_at),
            ],
          }))}
        />
      </Panel>
    );
  } else if (current === "help" || current === "support-disputes") {
    content = (
      <>
        {current === "help" && (
          <Panel title="Open a Help case">
            <form action={helpIntake} className="work-form">
              <Field label="Reason">
                <Select name="category" value="other" items={caseCategories} />
              </Field>
              <div className="work-grid">
                <Field label="Related order">
                  <Select
                    name="order"
                    required={false}
                    items={orders.map((o) => [o.id, o.title] as const)}
                  />
                </Field>
                <Field label="Related commission">
                  <Select
                    name="project"
                    required={false}
                    items={commissions
                      .filter((p) => p.status !== "draft")
                      .map((p) => [p.id, p.brief.object] as const)}
                  />
                </Field>
              </div>
              <Field label="Describe the issue">
                <textarea name="reason" maxLength={1200} required />
              </Field>
              <button className="work-button">Open Help case</button>
              <Link href="/faq">Read FAQs</Link>
            </form>
          </Panel>
        )}
        <Panel title="Case queue">
          <Filter query={q} action={path} />
          <Table
            columns={["Case", "Owner", "Priority", "Status", "Due"]}
            rows={caseRows}
            query={q}
          />
        </Panel>
      </>
    );
  } else if (current === "settings") {
    const account = await accountSettings(db, actor.id);
    if (!account) notFound();
    const notice = admin ? await queueNote(db, actor.id) : null;
    content = (
      <>
        <Panel title="Account details">
          <form action={saveWorkspaceSettings} className="work-form">
            <p>{account.email}</p>
            <Field label="Display name">
              <input
                name="name"
                defaultValue={account.display_name}
                maxLength={100}
                required
              />
            </Field>
            <Field label="Mobile contact">
              <input
                name="mobile"
                type="tel"
                defaultValue={account.mobile ?? ""}
                maxLength={32}
              />
            </Field>
            <Field label="Workspace language">
              <Select
                name="locale"
                value={account.locale}
                items={[
                  ["en", "English"],
                  ["hi", "Hindi"],
                ]}
              />
            </Field>
            {(actor.role === "buyer" || studio) && (
              <Field label="Order message language">
                <Select
                  name="messageLanguage"
                  value={
                    account.communication_language ??
                    (account.language === "hi" ? "hi" : "en")
                  }
                  items={Object.entries(messageLanguages)}
                />
              </Field>
            )}
            {studio && (
              <>
                <Field label="Maker contact language">
                  <Select
                    name="language"
                    value={account.language ?? "hi"}
                    items={[
                      ["en", "English"],
                      ["hi", "Hindi"],
                    ]}
                  />
                </Field>
                <Field label="Maker contact method">
                  <Select
                    name="channel"
                    value={account.channel ?? "studio"}
                    items={["studio", "phone", "mixed"]}
                  />
                </Field>
                <Field label="Maker telephone">
                  <input
                    name="phone"
                    type="tel"
                    defaultValue={account.phone ?? ""}
                    maxLength={32}
                  />
                </Field>
              </>
            )}
            <button className="work-button">Save preferences</button>
            <Link href="/recover">Reset password</Link>
          </form>
        </Panel>
        {admin && (
          <Panel title="Shared operations settings">
            <form action={saveQueueNote} className="work-form">
              <Field label="Overview notice">
                <textarea
                  name="note"
                  maxLength={400}
                  defaultValue={notice ?? ""}
                />
              </Field>
              <button className="work-button">Save operations notice</button>
            </form>
          </Panel>
        )}
      </>
    );
  } else if (
    current === "maker-listings" ||
    current === "artwork" ||
    current === "availability-pricing"
  ) {
    const commitments =
      studio && current === "availability-pricing"
        ? await makerCommitments(db, actor.id)
        : [];
    content = (
      <>
        {studio && myMaker && (
          <Panel>
            <Link
              className="work-button"
              href={"/operations/makers/" + myMaker.slug}
            >
              {current === "availability-pricing"
                ? "Manage pricing and availability"
                : "Open catalogue drafts"}
            </Link>
          </Panel>
        )}
        <Panel title="Listings">
          <Filter query={q} action={path} />
          <Table
            columns={[
              "Artwork",
              "Artisan",
              "Offer",
              "Price",
              "Status",
              "Record",
            ]}
            rows={listingRows}
            query={q}
          />
        </Panel>
        {commitments.map((c) => (
          <Panel key={c.slug} title={"Committed slots · " + c.title}>
            <p>{c.remaining} slots remaining.</p>
            <form action={recordSlots.bind(null, c.slug)} className="work-form">
              <Field label="New slots for the next seven days">
                <input
                  type="number"
                  name="count"
                  min={1}
                  max={5}
                  defaultValue={1}
                  required
                />
              </Field>
              <label>
                <input type="checkbox" name="commitment" required /> Confirm
                this capacity
              </label>
              <button className="work-button">
                Record capacity commitment
              </button>
            </form>
          </Panel>
        ))}
      </>
    );
  } else if (current === "earnings-payouts" || current === "payments-payouts") {
    const finance = await financeOverview(db, actor.id);
    content = (
      <>
        <Panel title="Simulated order payouts">
          <Table
            columns={["Order", "Artisan", "Payout", "Date"]}
            rows={finance.payouts.map((item) => ({
              key: item.reference,
              values: [
                <Link key="payout" href={"/orders/" + item.order_id}>
                  {item.title}
                </Link>,
                item.maker,
                amount(item.amount_minor),
                dateLabel(item.created_at),
              ],
            }))}
          />
        </Panel>
        <Panel title="Simulated commission materials advances">
          <Table
            columns={["Commission", "Artisan", "Advance"]}
            rows={finance.materials.map((item) => ({
              key: item.id,
              values: [
                <Link key="advance" href={"/commissions/" + item.id}>
                  {item.title}
                </Link>,
                item.maker,
                amount(item.advance),
              ],
            }))}
          />
        </Panel>
        {admin && (
          <Panel title="Simulated payment activity">
            <Table
              columns={["Operation", "Reference", "Outcome", "Date"]}
              rows={finance.transactions.map((item, index) => ({
                key: item.reference + index,
                values: [
                  item.operation,
                  item.reference,
                  <Status key="state" value={item.outcome} />,
                  dateLabel(item.created_at),
                ],
              }))}
            />
          </Panel>
        )}
      </>
    );
  } else if (current === "stories") {
    content = (
      <Panel title="Story material">
        {myMaker ? (
          <Link
            className="work-button"
            href={"/operations/makers/" + myMaker.slug + "#stories"}
          >
            Review and draft maker stories
          </Link>
        ) : (
          <p className="work-empty">There is no linked maker profile.</p>
        )}
      </Panel>
    );
  } else if (current === "tasks" || current === "coordinator-management") {
    content = (
      <>
        {admin && (
          <Panel title="Coordinator directory">
            <Table
              columns={["Coordinator", "Email", "Artisans", "Open tasks"]}
              rows={staff
                .filter((p) => p.role === "coordinator")
                .map((p) => ({
                  key: p.id,
                  values: [
                    <Drawer key="profile" label={p.name}>
                      <p>{p.email}</p>
                      {p.makers.length ? (
                        <ul>
                          {p.makers.map((m) => (
                            <li key={m.slug}>
                              <Link href={"/operations/makers/" + m.slug}>
                                {m.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p>No artisans assigned.</p>
                      )}
                    </Drawer>,
                    p.email,
                    p.maker_count,
                    p.open_tasks,
                  ],
                }))}
            />
          </Panel>
        )}
        {admin && (
          <div className="work-grid">
            <Panel title="Assign artisan">
              <form
                action={fieldAction.bind(null, "", "assign")}
                className="work-form"
              >
                <Field label="Artisan">
                  <Select name="maker" items={makerOptions} />
                </Field>
                <Field label="Coordinator">
                  <Select name="coordinator" items={coordinatorOptions} />
                </Field>
                <label>
                  <input type="checkbox" name="move" /> Transfer active work
                  from previous coordinators
                </label>
                <button className="work-button">Save assignment</button>
              </form>
            </Panel>
            <Panel title="Assign fieldwork">
              <TaskAssignForm
                makers={makerOptions}
                coordinators={coordinatorOptions}
              />
            </Panel>
          </div>
        )}
        <Panel title="Field tasks">
          <Filter query={q} action={path} />
          <Table
            columns={[
              "Task",
              "Artisan",
              "Coordinator",
              "Status",
              "Due",
              "Next action",
            ]}
            rows={taskRows}
            query={q}
          />
        </Panel>
        {admin && (
          <Panel title="Field activity">
            <Table
              columns={["Artisan", "Activity", "Evidence note", "Date"]}
              rows={(await fieldActivity(db, actor.id)).map((e) => ({
                key: e.id,
                values: [e.maker, e.kind, e.note, dateLabel(e.created_at)],
              }))}
            />
          </Panel>
        )}
      </>
    );
  } else if (current === "field-visits") {
    content = (
      <Panel title="Visit schedule">
        <Table
          columns={["Visit", "Artisan", "Planned", "Status", "Outcome"]}
          rows={(await visitQueue(db, actor.id)).map((v) => ({
            key: v.id,
            values: [
              <Link key="visit" href={"/field-tasks/" + v.task_id}>
                {v.purpose}
              </Link>,
              v.maker,
              dateLabel(v.planned_on),
              <Status key="state" value={v.state} />,
              v.outcome ?? "—",
            ],
          }))}
        />
        <Link href="/coordinator/tasks">
          Schedule a visit from an assigned task
        </Link>
      </Panel>
    );
  } else if (current === "activity") {
    content = (
      <Panel title="Activity and handoffs">
        <Table
          columns={["Artisan", "Activity", "Evidence note", "Date"]}
          rows={(await fieldActivity(db, actor.id)).map((e) => ({
            key: e.id,
            values: [
              <Link
                key="record"
                href={
                  e.task_id
                    ? "/field-tasks/" + e.task_id
                    : "/operations/makers/" + e.maker_slug
                }
              >
                {e.maker}
              </Link>,
              e.kind,
              e.note,
              dateLabel(e.created_at),
            ],
          }))}
        />
      </Panel>
    );
  } else if (
    ["assigned-artisans", "onboarding", "artisans"].includes(current)
  ) {
    const leads =
      current === "assigned-artisans" ? [] : await outreach(db, actor.id);
    const catalogues = admin
      ? await Promise.all([
          db.query<{ slug: string; name: string }>(
            "SELECT slug,name FROM catalogue.regions ORDER BY name",
          ),
          db.query<{ slug: string; name: string }>(
            "SELECT slug,name FROM catalogue.crafts ORDER BY name",
          ),
        ])
      : null;
    const groups = Map.groupBy(leads, (row) => row.maker_slug ?? row.slug);
    content = (
      <>
        <Panel title="Artisans">
          <Filter query={q} action={path} />
          <Table
            columns={["Artisan", "Region", "Onboarding", "Selling"]}
            rows={makerRows}
            query={q}
          />
        </Panel>
        {current !== "assigned-artisans" && (
          <Panel title="Outreach candidates">
            <p>
              Recommendations consider contact evidence, explicit purchase
              interest and waiting time. Confirm uncertain identities from the
              source stories.
            </p>
            {[...groups].map(([key, sources]) => {
              const first = sources[0];
              return (
                <Drawer
                  key={key}
                  label={
                    (first.maker ?? "Uncertain match") +
                    " · " +
                    (first.region ?? "Region unknown") +
                    " · " +
                    sources.length +
                    " source(s)"
                  }
                >
                  {first.maker_slug && (
                    <Link href={"/operations/makers/" + first.maker_slug}>
                      Open onboarding record
                    </Link>
                  )}
                  {sources.map((item) => (
                    <div key={item.slug} className="work-panel">
                      <Link href={"/explore/" + item.slug}>{item.title}</Link>
                      <p>
                        {item.private_contact
                          ? "Contact lead recorded"
                          : "Contact lead needed"}{" "}
                        · {item.buy_interest} purchase interests
                      </p>
                      {item.reason && <p>Match evidence · {item.reason}</p>}
                      {admin && (
                        <Drawer label="Record a verified match">
                          <form
                            action={outreachAction.bind(null, "match")}
                            className="work-form"
                          >
                            <input
                              type="hidden"
                              name="story"
                              value={item.slug}
                            />
                            <Field label="Existing artisan">
                              <Select name="maker" items={makerOptions} />
                            </Field>
                            <Field label="Matching evidence">
                              <textarea
                                name="reason"
                                required
                                maxLength={1200}
                              />
                            </Field>
                            <button className="work-button">
                              Link outreach source
                            </button>
                          </form>
                        </Drawer>
                      )}
                      {admin && !item.maker_slug && catalogues && (
                        <Drawer label="Create a new candidate">
                          <form
                            action={outreachAction.bind(null, "create")}
                            className="work-form"
                          >
                            <input
                              type="hidden"
                              name="story"
                              value={item.slug}
                            />
                            <Field label="Artisan name">
                              <input name="name" required maxLength={100} />
                            </Field>
                            <Field label="Region">
                              <Select
                                name="region"
                                items={catalogues[0].rows.map(
                                  (v) => [v.slug, v.name] as const,
                                )}
                              />
                            </Field>
                            <Field label="Craft">
                              <Select
                                name="craft"
                                items={catalogues[1].rows.map(
                                  (v) => [v.slug, v.name] as const,
                                )}
                              />
                            </Field>
                            <Field label="Identification evidence">
                              <textarea
                                name="reason"
                                required
                                maxLength={1200}
                              />
                            </Field>
                            <button className="work-button">
                              Create candidate
                            </button>
                          </form>
                        </Drawer>
                      )}
                    </div>
                  ))}
                </Drawer>
              );
            })}
            {!groups.size && (
              <p className="work-empty">
                No outreach sources in this workspace.
              </p>
            )}
          </Panel>
        )}
      </>
    );
  } else if (current === "buyers") {
    const selected = staff.find(
      (item) => item.role === "buyer" && item.id === query?.record,
    );
    const [related, relatedCases] = selected
      ? await Promise.all([
          orderList(db, selected.id),
          supportQueue(db, selected.id),
        ])
      : [[], []];
    content = (
      <>
        <Panel>
          <Filter query={q} action={path} />
          <Table
            columns={["Buyer", "Email", "Status"]}
            rows={buyerRows}
            query={q}
          />
        </Panel>
        {selected && (
          <Panel title={selected.name}>
            <p>{selected.email}</p>
            <Link
              href={
                "/admin/orders?q=" + encodeURIComponent(related[0]?.id ?? "")
              }
            >
              View order context
            </Link>
            <ul>
              {related.map((order) => (
                <li key={order.id}>
                  <Link href={"/orders/" + order.id}>{order.title}</Link>
                </li>
              ))}
            </ul>
            <h3>Help cases</h3>
            <ul>
              {relatedCases.map((item) => (
                <li key={item.id}>
                  <Link href={"/cases/" + item.id}>
                    {item.category} · {item.status}
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </>
    );
  } else if (search) {
    content = q ? (
      <div className="work-grid">
        <Panel title="Buyers">
          <Table
            columns={["Buyer", "Email", "Status"]}
            rows={buyerRows}
            query={q}
          />
        </Panel>
        <Panel title="Artisans">
          <Table
            columns={["Artisan", "Region", "Onboarding", "Selling"]}
            rows={makerRows}
            query={q}
          />
        </Panel>
        <Panel title="Orders">
          <Table
            columns={["Order", "Type", "Status", "Opened"]}
            rows={orderRows}
            query={q}
          />
        </Panel>
        <Panel title="Commissions">
          <Table
            columns={["Project", "Artisan", "Status", "Route"]}
            rows={projectRows}
            query={q}
          />
        </Panel>
        <Panel title="Listings">
          <Table
            columns={[
              "Artwork",
              "Artisan",
              "Offer",
              "Price",
              "Status",
              "Record",
            ]}
            rows={listingRows}
            query={q}
          />
        </Panel>
      </div>
    ) : (
      <Panel>
        <p className="work-empty">
          Search by a name, title or record reference.
        </p>
      </Panel>
    );
  }

  return (
    <WorkspaceFrame
      actor={actor}
      locale={locale}
      title={title ?? workspaceTitle(role)}
      current={current}
    >
      <Feedback code={feedback} />
      {content}
    </WorkspaceFrame>
  );
}
