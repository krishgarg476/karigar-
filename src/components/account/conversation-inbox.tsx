import Link from "next/link";
import Image from "next/image";
import type { ConversationSummary } from "@/server/data/messaging-inbox";

export function ConversationInbox({
  threads,
  path,
  query,
  filter,
}: {
  threads: ConversationSummary[];
  path: string;
  query: string;
  filter: string;
}) {
  const word = query.trim().toLocaleLowerCase();
  const results = threads.filter(
    (item) =>
      [item.title, item.maker, item.counterpart, item.state].some((value) =>
        value?.toLocaleLowerCase().includes(word),
      ) &&
      (!filter ||
        filter === item.kind ||
        (filter === "unread" && item.unread > 0)),
  );
  return (
    <section className="conversation-inbox" aria-label="Conversations">
      <form action={path} className="message-inbox-filter" role="search">
        <label>
          Find a conversation
          <input
            type="search"
            name="q"
            defaultValue={query}
            maxLength={120}
            placeholder="Artwork, project or participant"
          />
        </label>
        <label>
          Show
          <select name="thread" defaultValue={filter}>
            <option value="">All conversations</option>
            <option value="order">Orders</option>
            <option value="commission">Commissions</option>
            <option value="unread">Unread</option>
          </select>
        </label>
        <button className="message-button message-primary">
          Apply filters
        </button>
      </form>
      {results.length ? (
        <ul className="message-inbox-list">
          {results.map((item) => (
            <li key={item.kind + item.id}>
              <Link
                href={
                  (item.kind === "order"
                    ? "/order-messages/"
                    : "/commissions/") + item.id
                }
              >
                <div className="inbox-art">
                  {item.art && (
                    <Image
                      src={item.art}
                      width={64}
                      height={64}
                      unoptimized
                      alt=""
                    />
                  )}
                </div>
                <div>
                  <small>
                    {item.kind === "order" ? "Order" : "Commission"} ·{" "}
                    {item.maker}
                  </small>
                  <strong>{item.title || "Commission project"}</strong>
                  <span>{item.counterpart}</span>
                </div>
                <div className="inbox-meta">
                  <time dateTime={item.last_at.toISOString()}>
                    {new Intl.DateTimeFormat("en-IN", {
                      dateStyle: "medium",
                      timeZone: "Asia/Kolkata",
                    }).format(item.last_at)}
                  </time>
                  {item.unread > 0 && (
                    <span className="inbox-unread">{item.unread} unread</span>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="inbox-empty">
          {threads.length
            ? "No conversations match these filters."
            : "No conversations yet. Order and commission threads will appear here."}
        </p>
      )}
    </section>
  );
}
