import Link from "next/link";
import type { ReactNode } from "react";
import { leaveAccount } from "@/app/actions/account";
import { PublicShell } from "@/components/public/shell";
import type { Locale } from "@/lib/i18n";
import { workspacePaths, type Actor } from "@/server/data/identity";

export const workspaceSections = {
  buyer: [
    ["orders", "My Orders"],
    ["commissions", "My Commissions"],
    ["messages", "Messages"],
    ["saved", "Saved"],
    ["contributions", "My Contributions"],
    ["help", "Help & Support"],
    ["settings", "Account Settings"],
  ],
  artisan: [
    ["artwork", "My Artwork"],
    ["orders-requests", "Orders & Requests"],
    ["commissions", "Commission Projects"],
    ["messages", "Messages"],
    ["stories", "My Stories"],
    ["availability-pricing", "Availability & Pricing"],
    ["earnings-payouts", "Earnings & Payouts"],
    ["help", "Help & Support"],
    ["settings", "Account Settings"],
  ],
  coordinator: [
    ["assigned-artisans", "Assigned Artisans"],
    ["onboarding", "Maker Onboarding"],
    ["field-visits", "Field Visits"],
    ["tasks", "Assigned Tasks"],
    ["visual-brief-delivery", "Visual Brief Delivery"],
    ["activity", "Activity Records"],
  ],
  admin: [
    ["buyers", "Buyers"],
    ["artisans", "Artisans"],
    ["maker-listings", "Maker Listings"],
    ["orders", "Orders"],
    ["commissions", "Commissions"],
    ["messages", "Messages"],
    ["support-disputes", "Support & Disputes"],
    ["payments-payouts", "Payments & Payouts"],
    ["coordinator-management", "Coordinator Management"],
    ["reports-analytics", "Reports & Analytics"],
    ["settings", "Settings"],
  ],
} as const;

const roleLabel = {
  buyer: "Buyer workspace",
  artisan: "Artisan Studio",
  coordinator: "Coordinator workspace",
  admin: "Central Admin",
};
const hindiLabels: Record<string, string> = {
  "Buyer workspace": "खरीदार कार्यक्षेत्र",
  "Artisan Studio": "कारीगर स्टूडियो",
  "Coordinator workspace": "समन्वयक कार्यक्षेत्र",
  "Central Admin": "केंद्रीय प्रशासन",
  Overview: "अवलोकन",
  "My Orders": "मेरे ऑर्डर",
  "My Commissions": "मेरे कमीशन",
  Messages: "संदेश",
  Saved: "सहेजे गए",
  "My Contributions": "मेरे योगदान",
  "Help & Support": "सहायता",
  "Account Settings": "खाता सेटिंग्स",
  "My Artwork": "मेरी कलाकृतियाँ",
  "Orders & Requests": "ऑर्डर और अनुरोध",
  "Commission Projects": "कमीशन परियोजनाएँ",
  "My Stories": "मेरी कहानियाँ",
  "Availability & Pricing": "उपलब्धता और मूल्य",
  "Earnings & Payouts": "आय और भुगतान",
  "Assigned Artisans": "आवंटित कारीगर",
  "Maker Onboarding": "कारीगर से संपर्क",
  "Field Visits": "क्षेत्रीय दौरे",
  "Assigned Tasks": "आवंटित कार्य",
  "Visual Brief Delivery": "दृश्य सामग्री की डिलीवरी",
  "Activity Records": "गतिविधि रिकॉर्ड",
  Buyers: "खरीदार",
  Artisans: "कारीगर",
  "Maker Listings": "कारीगर की सूचियाँ",
  Orders: "ऑर्डर",
  Commissions: "कमीशन",
  "Support & Disputes": "सहायता और विवाद",
  "Payments & Payouts": "भुगतान और आय",
  "Coordinator Management": "समन्वयक प्रबंधन",
  "Reports & Analytics": "रिपोर्ट और आँकड़े",
  Settings: "सेटिंग्स",
  Notifications: "सूचनाएँ",
  "Operational search": "कार्य संचालन में खोज",
  "Workspace sections": "कार्य क्षेत्र के अनुभाग",
  "Sign out": "साइन आउट करें",
  "Search operations": "कार्य संचालन में खोजें",
  Search: "खोजें",
};

export function WorkspaceFrame({
  actor,
  locale,
  title,
  current,
  children,
}: {
  actor: Actor;
  locale: Locale;
  title: string;
  current?: string;
  children: ReactNode;
}) {
  const root = workspacePaths[actor.role];
  const local = (label: string) =>
    locale === "hi" ? (hindiLabels[label] ?? label) : label;
  const sections = [
    ["", "Overview"],
    ...workspaceSections[actor.role],
    ["notifications", "Notifications"],
  ];
  return (
    <PublicShell locale={locale} accountPath={root}>
      <div className="work-shell">
        <aside className="work-sidebar">
          <div className="work-identity">
            <span aria-hidden="true">
              {actor.display_name.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <strong>{local(roleLabel[actor.role])}</strong>
              <small>{actor.display_name}</small>
            </div>
          </div>
          <nav aria-label={local("Workspace sections")}>
            {sections.map(([key, name]) => (
              <Link
                key={key}
                href={key ? root + "/" + key : root}
                aria-current={key === current ? "page" : undefined}
              >
                {local(name)}
              </Link>
            ))}
          </nav>
          <form action={leaveAccount}>
            <button type="submit" className="work-quiet">
              {local("Sign out")}
            </button>
          </form>
        </aside>
        <section className="work-main">
          <header className="work-heading">
            <div>
              <p className="editorial-kicker">
                {local(roleLabel[actor.role])} · Preview
              </p>
              <h1>{local(title)}</h1>
            </div>
            {actor.role === "admin" && (
              <form
                action="/admin/search"
                className="work-search"
                role="search"
              >
                <label className="sr-only" htmlFor="workspace-search">
                  {local("Search operations")}
                </label>
                <input
                  id="workspace-search"
                  name="q"
                  placeholder={local("Search operations")}
                  maxLength={80}
                  required
                />
                <button className="work-quiet">{local("Search")}</button>
              </form>
            )}
          </header>
          {children}
        </section>
      </div>
    </PublicShell>
  );
}

export function workspaceTitle(role: Actor["role"]) {
  return roleLabel[role];
}

export function Panel({
  title,
  children,
  id,
}: {
  title?: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section className="work-panel" id={id}>
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}

export function Status({ value }: { value: string }) {
  return (
    <span
      className="work-status"
      data-state={value.toLowerCase().replaceAll(" ", "-")}
    >
      {value.replaceAll("_", " ").replaceAll("-", " ")}
    </span>
  );
}

export function Feedback({ code }: { code?: string }) {
  return code ? (
    <p className="work-feedback" role={code === "saved" ? "status" : "alert"}>
      {code === "saved"
        ? "Changes saved."
        : "The change could not be saved. Check the current record and permissions."}
    </p>
  ) : null;
}

export function Metrics({
  items,
}: {
  items: readonly (readonly [string, ReactNode, string?])[];
}) {
  return (
    <div className="work-metrics">
      {items.map(([label, value, href]) => (
        <div className="work-metric" key={label}>
          {href ? (
            <Link href={href}>
              {label} <span aria-hidden="true">↗</span>
            </Link>
          ) : (
            <p>{label}</p>
          )}
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}

export type TableRow = { key: string; values: ReactNode[]; search?: string };
export function Table({
  columns,
  rows,
  empty = "No matching records.",
  query = "",
}: {
  columns: string[];
  rows: TableRow[];
  empty?: string;
  query?: string;
}) {
  const matches = query
    ? rows.filter((row) =>
        row.search?.toLowerCase().includes(query.toLowerCase()),
      )
    : rows;
  return matches.length ? (
    <div className="work-table-scroll">
      <table className="work-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th scope="col" key={column}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matches.map((row) => (
            <tr key={row.key}>
              {row.values.map((cell, index) => (
                <td key={index}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="work-empty">{empty}</p>
  );
}

export function Filter({ query, action }: { query: string; action: string }) {
  return (
    <form className="work-filter" action={action} role="search">
      <label>
        Filter records{" "}
        <input
          name="q"
          defaultValue={query}
          maxLength={80}
          placeholder="Name, status or reference"
        />
      </label>
      <button className="work-quiet">Apply</button>
      {query && <Link href={action}>Clear</Link>}
    </form>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="work-field">
      {label}
      {children}
    </label>
  );
}

export function Select({
  name,
  items,
  value,
  required = true,
}: {
  name: string;
  items: readonly (string | readonly [string, string])[];
  value?: string;
  required?: boolean;
}) {
  return (
    <select name={name} defaultValue={value ?? ""} required={required}>
      <option value="">{required ? "Choose…" : "None"}</option>
      {items.map((item) =>
        typeof item === "string" ? (
          <option value={item} key={item}>
            {item.replaceAll("-", " ")}
          </option>
        ) : (
          <option value={item[0]} key={item[0]}>
            {item[1]}
          </option>
        ),
      )}
    </select>
  );
}

export function Drawer({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <details className="work-drawer">
      <summary>{label}</summary>
      <div>{children}</div>
    </details>
  );
}

export const dateLabel = (value: Date | string | null | undefined) =>
  value
    ? (typeof value === "string" ? value : value.toISOString()).slice(0, 10)
    : "—";
export const amount = (value: number | null) =>
  value === null
    ? "By proposal"
    : Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
      }).format(value / 100);
