import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { makerAction } from "@/app/actions/workspace";
import { ListingOptionEditor } from "@/components/account/listing-option-editor";
import {
  Drawer,
  Feedback,
  Field,
  Panel,
  Select,
  Status,
  Table,
  WorkspaceFrame,
  amount,
  dateLabel,
} from "@/components/account/workspace-ui";
import {
  channels,
  contactStages,
  devices,
  interests,
  makerDetail,
  type ListingRow,
} from "@/server/data/maker-operations";
import { getLocale } from "@/server/i18n/preference";
import { getActor, getDatabase } from "@/server/runtime";
import type { OptionRules } from "@/lib/commerce";

function ListingForm({
  maker,
  listing,
  crafts,
  kind,
}: {
  maker: string;
  listing?: ListingRow;
  crafts: readonly (readonly [string, string])[];
  kind?: "store" | "made_for_you";
}) {
  return (
    <form
      action={makerAction.bind(null, maker, "listing-draft")}
      className="work-form"
    >
      {listing ? (
        <>
          <input type="hidden" name="listing" value={listing.slug} />
          <input type="hidden" name="offer" value={listing.type} />
        </>
      ) : (
        <div className="work-grid">
          {kind ? (
            <input type="hidden" name="offer" value={kind} />
          ) : (
            <Field label="Offer">
              <Select
                name="offer"
                value="artisan"
                items={[
                  ["artisan", "Maker-held artwork"],
                  ["commission", "Commission enquiry"],
                ]}
              />
            </Field>
          )}
          <Field label="Craft">
            <Select name="craft" items={crafts} />
          </Field>
        </div>
      )}
      <Field label="Artwork title">
        <input
          name="title"
          defaultValue={listing?.title}
          maxLength={120}
          required
        />
      </Field>
      <Field label="Material">
        <input
          name="material"
          defaultValue={listing?.material}
          maxLength={140}
          required
        />
      </Field>
      <Field label="Dimensions">
        <input
          name="dimensions"
          maxLength={100}
          defaultValue={listing?.dimensions ?? undefined}
          required={kind === "store"}
        />
      </Field>
      <Field label="Description">
        <textarea
          name="description"
          defaultValue={listing?.summary}
          maxLength={1200}
          required
        />
      </Field>
      {listing?.type !== "commission" && (
        <Field label="Artwork price in INR (enquiries use a proposal)">
          <input
            name="price"
            type="number"
            min="0.01"
            step=".01"
            defaultValue={
              listing?.price_minor ? listing.price_minor / 100 : undefined
            }
          />
        </Field>
      )}
      <Field label="Terms, availability and maker payout expectations">
        <textarea
          name="terms"
          defaultValue={listing?.terms}
          maxLength={1200}
          required
        />
      </Field>
      {(kind === "made_for_you" || listing?.type === "made_for_you") && (
        <ListingOptionEditor approved={listing?.rules} />
      )}
      <button className="work-button">Save listing draft</button>
    </form>
  );
}

function ConfigurationReview({ rules }: { rules: OptionRules }) {
  return (
    <>
      <p>Base making time · {rules.baseDays} days</p>
      {rules.groups.map((group) => (
        <Table
          key={group.id}
          columns={[group.label, "Price adjustment", "Additional days"]}
          rows={group.options.map((option) => ({
            key: option.id,
            values: [option.label, amount(option.minor), option.days + " days"],
          }))}
        />
      ))}
      {rules.excluded.length > 0 && (
        <p>
          Unavailable combinations ·{" "}
          {rules.excluded
            .map((pair) =>
              rules.groups
                .map(
                  (group) =>
                    group.options.find((option) => option.id === pair[group.id])
                      ?.label,
                )
                .filter(Boolean)
                .join(" + "),
            )
            .join(", ")}
        </p>
      )}
    </>
  );
}

export default async function MakerOperations({
  params,
  searchParams,
}: {
  params: Promise<{ maker: string }>;
  searchParams: Promise<{ feedback?: string }>;
}) {
  const [{ maker }, query, actor, locale] = await Promise.all([
    params,
    searchParams,
    getActor(),
    getLocale(),
  ]);
  if (!actor) redirect("/sign-in");
  const data = await makerDetail(await getDatabase(), actor.id, maker);
  if (!data) notFound();
  const {
    profile,
    access,
    stories,
    storyRequests,
    draft,
    listings,
    drafts,
    history,
    contactLeads,
  } = data;
  const artisan = access === "artisan",
    admin = access === "admin";
  const crafts = data.crafts.map((c) => [c.slug, c.name] as const);
  return (
    <WorkspaceFrame actor={actor} locale={locale} title={profile.name}>
      <Feedback code={query.feedback} />
      <Panel title="Maker record">
        <p>
          {profile.region} · {profile.language === "hi" ? "Hindi" : "English"} ·{" "}
          {profile.channel ?? "Contact method pending"}
        </p>
        <p>
          {profile.account_id ? "Studio account linked" : "Assisted contact"} ·{" "}
          <Status
            value={
              profile.selling
                ? "Selling approved"
                : "Selling permission pending"
            }
          />
        </p>
        {profile.featured && (
          <Link href={"/makers/" + maker}>Open public profile</Link>
        )}
        {artisan && !profile.selling && (
          <form
            action={makerAction.bind(null, maker, "selling")}
            className="work-form"
          >
            <label>
              <input type="checkbox" name="confirm" required /> I choose to sell
              through the Karigar preview.
            </label>
            <button className="work-button">
              Confirm selling participation
            </button>
          </form>
        )}
      </Panel>
      {!artisan && (
        <Panel title="Onboarding and assisted contact">
          {contactLeads.length > 0 && (
            <Drawer label="Private outreach leads">
              <ul>
                {contactLeads.map((item, index) => (
                  <li key={index}>
                    {item.title} · {item.lead}
                  </li>
                ))}
              </ul>
            </Drawer>
          )}
          <form
            action={makerAction.bind(null, maker, "onboarding")}
            className="work-form"
          >
            <div className="work-grid">
              <Field label="Contact stage">
                <Select
                  name="stage"
                  items={contactStages}
                  value={profile.stage ?? "assigned"}
                />
              </Field>
              <Field label="Device access">
                <Select
                  name="device"
                  items={devices}
                  value={profile.device ?? "unknown"}
                />
              </Field>
              <Field label="Story interest">
                <Select
                  name="story"
                  items={interests}
                  value={profile.story_interest ?? "unknown"}
                />
              </Field>
              <Field label="Selling interest">
                <Select
                  name="selling"
                  items={interests}
                  value={profile.selling_interest ?? "unknown"}
                />
              </Field>
              <Field label="Language">
                <Select
                  name="language"
                  items={[
                    ["en", "English"],
                    ["hi", "Hindi"],
                  ]}
                  value={profile.language ?? "hi"}
                />
              </Field>
              <Field label="Contact method">
                <Select
                  name="channel"
                  items={channels}
                  value={profile.channel ?? "phone"}
                />
              </Field>
              <Field label="Private telephone">
                <input
                  name="phone"
                  type="tel"
                  defaultValue={profile.phone ?? ""}
                  maxLength={32}
                />
              </Field>
              <Field label="Preferred contact hours">
                <input
                  name="hours"
                  defaultValue={profile.preferred_hours ?? ""}
                  maxLength={130}
                />
              </Field>
            </div>
            <Field label="Contact result or assisted-call note">
              <textarea
                name="note"
                defaultValue={profile.note ?? ""}
                maxLength={1200}
                required
              />
            </Field>
            <button className="work-button">Record onboarding contact</button>
          </form>
          <Drawer label="Simulate phone assistance">
            <form
              action={makerAction.bind(null, maker, "phone-help")}
              className="work-form"
            >
              <Field label="Purpose or evidence of contact">
                <textarea name="note" required maxLength={1200} />
              </Field>
              <label>
                <input name="missed" type="checkbox" /> Simulate missed call
              </label>
              <button className="work-button">
                Record simulated phone assistance
              </button>
            </form>
          </Drawer>
          {admin && !profile.account_id && (
            <Drawer label="Provision optional Studio access">
              <form
                action={makerAction.bind(null, maker, "provision")}
                className="work-form"
              >
                <Field label="Artisan email">
                  <input name="email" type="email" required />
                </Field>
                <p>
                  The artisan sets their password through account recovery using
                  the local recovery inbox.
                </p>
                <button className="work-button">Create Studio account</button>
              </form>
            </Drawer>
          )}
        </Panel>
      )}
      <Panel title="Public profile">
        <p>{profile.biography}</p>
        <Drawer label="Draft profile wording">
          <form
            action={makerAction.bind(null, maker, "profile-draft")}
            className="work-form"
          >
            <Field label="Proposed biography">
              <textarea
                name="biography"
                defaultValue={draft?.biography ?? profile.biography}
                maxLength={1200}
                required
              />
            </Field>
            <button className="work-button">Save profile draft</button>
          </form>
        </Drawer>
        {draft && !draft.approved_at && (
          <>
            <p className="work-notes">{draft.biography}</p>
            {artisan && (
              <form
                action={makerAction.bind(null, maker, "profile")}
                className="work-form"
              >
                <input type="hidden" name="subject" value={draft.revision} />
                <label>
                  <input type="checkbox" name="confirm" required /> Approve this
                  biography for my public profile
                </label>
                <button className="work-button">
                  Publish approved profile
                </button>
              </form>
            )}
          </>
        )}
      </Panel>
      <Panel title="Story representations" id="stories">
        {stories.map((s) => (
          <Drawer
            key={s.slug}
            label={
              s.title +
              " · " +
              (s.confirmed ? "Story confirmed" : "Awaiting maker confirmation")
            }
          >
            <p className="work-notes">{s.body}</p>
            {s.published && <Link href={"/explore/" + s.slug}>Open story</Link>}
            {artisan && !s.confirmed && (
              <form
                action={makerAction.bind(null, maker, "story")}
                className="work-form"
              >
                <input type="hidden" name="subject" value={s.slug} />
                <label>
                  <input type="checkbox" name="confirm" required /> Confirm the
                  story as shown
                </label>
                <button className="work-button">Confirm story</button>
              </form>
            )}
            {!artisan && !profile.selling && (
              <form action={makerAction.bind(null, maker, "review-link")}>
                <input type="hidden" name="story" value={s.slug} />
                <button className="work-quiet">Open private review link</button>
              </form>
            )}
          </Drawer>
        ))}
        <Drawer label="Draft maker story">
          <form
            action={makerAction.bind(null, maker, "story-draft")}
            className="work-form"
          >
            <Field label="Title">
              <input name="title" required maxLength={120} />
            </Field>
            <Field label="Craft">
              <Select name="craft" items={crafts} />
            </Field>
            <Field label="Proposed story">
              <textarea name="body" required maxLength={2000} />
            </Field>
            <button className="work-button">Save story draft</button>
          </form>
        </Drawer>
        <Table
          columns={["Review request", "Story", "Details", "Received"]}
          rows={storyRequests.map((item, index) => ({
            key: String(index),
            values: [
              item.kind,
              item.title,
              item.body,
              dateLabel(item.created_at),
            ],
          }))}
          empty="No private review requests."
        />
      </Panel>
      <Panel title="Listings and maker terms">
        {!profile.selling && (
          <p>
            Listing publication opens after the maker confirms selling
            participation.
          </p>
        )}
        {listings.map((l) => (
          <section id={"listing-" + l.slug} key={l.slug} className="work-panel">
            <h3>{l.title}</h3>
            <p>
              <Status value={l.published ? "published" : "paused"} /> · {l.type}{" "}
              · {amount(l.price_minor)} · Terms v{l.version}
            </p>
            <p>{l.terms}</p>
            {l.type === "store" && (
              <p>
                {l.custody_reference
                  ? `Simulated custody received · ${l.custody_reference}`
                  : "Waiting for a simulated central custody receipt"}
              </p>
            )}
            {l.rules && (
              <Drawer label="Approved configuration">
                <ConfigurationReview rules={l.rules} />
              </Drawer>
            )}
            {access === "admin" &&
              l.type === "store" &&
              !l.custody_reference && (
                <Drawer label="Record simulated custody">
                  <form
                    action={makerAction.bind(null, maker, "receive-custody")}
                    className="work-form"
                  >
                    <input type="hidden" name="listing" value={l.slug} />
                    <Field label="Public receipt reference">
                      <input
                        name="reference"
                        pattern="[A-Za-z0-9][A-Za-z0-9\-]{2,69}"
                        maxLength={70}
                        required
                      />
                    </Field>
                    <Field label="Condition shown at checkout">
                      <textarea name="condition" maxLength={500} required />
                    </Field>
                    <label>
                      <input type="checkbox" name="confirm" required /> Record
                      simulated receipt of this exact finished piece
                    </label>
                    <button className="work-button">
                      Confirm simulated receipt
                    </button>
                  </form>
                </Drawer>
              )}
            {artisan && (l.published || l.type !== "store" || l.stock) && (
              <form
                action={makerAction.bind(
                  null,
                  maker,
                  l.published ? "pause" : "resume",
                )}
              >
                <input type="hidden" name="listing" value={l.slug} />
                <button className="work-quiet">
                  {l.published ? "Pause offer" : "Resume approved offer"}
                </button>
              </form>
            )}
            <Drawer label="Draft revised price or terms">
              <ListingForm maker={maker} listing={l} crafts={crafts} />
            </Drawer>
          </section>
        ))}
        <Drawer label="Draft a new listing">
          <ListingForm maker={maker} crafts={crafts} />
        </Drawer>
        <Drawer label="Draft store-held artwork">
          <p>
            The maker approves the offer. A simulated custody receipt is
            recorded separately before the maker can publish it.
          </p>
          <ListingForm maker={maker} crafts={crafts} kind="store" />
        </Drawer>
        <Drawer label="Draft a configurable design">
          <ListingForm maker={maker} crafts={crafts} kind="made_for_you" />
        </Drawer>
        {drafts.map((l) => (
          <Drawer key={l.id} label={l.title + " · " + l.state}>
            <p>{l.description}</p>
            <p>
              {l.material} · {amount(l.price_minor)}
            </p>
            <p className="work-notes">{l.terms}</p>
            {l.dimensions && <p>Dimensions · {l.dimensions}</p>}
            {l.rules && <ConfigurationReview rules={l.rules} />}
            {artisan && profile.selling && l.state === "pending" && (
              <form
                action={makerAction.bind(null, maker, "publish")}
                className="work-form"
              >
                <input type="hidden" name="draft" value={l.id} />
                <label>
                  <input type="checkbox" name="confirm" required /> Approve the
                  artwork, price, proceeds and terms shown
                </label>
                <button className="work-button">
                  {l.type === "store" && !l.listing_slug
                    ? "Approve store terms"
                    : "Approve and publish listing"}
                </button>
              </form>
            )}
            {artisan && l.state === "pending" && (
              <form
                action={makerAction.bind(null, maker, "decline")}
                className="work-form"
              >
                <input type="hidden" name="draft" value={l.id} />
                <label>
                  <input type="checkbox" name="confirm" required /> Decline this
                  draft
                </label>
                <button className="work-quiet">Decline listing draft</button>
              </form>
            )}
          </Drawer>
        ))}
        {artisan && profile.open_limit !== null && (
          <form
            action={makerAction.bind(null, maker, "capacity")}
            className="work-form"
          >
            <Field label="Maximum open commissions">
              <input
                name="limit"
                type="number"
                min={1}
                max={40}
                defaultValue={profile.open_limit}
                required
              />
            </Field>
            <label>
              <input type="checkbox" name="confirm" required /> Confirm this
              commission capacity
            </label>
            <button className="work-button">Update capacity</button>
          </form>
        )}
      </Panel>
      {!artisan && (
        <Panel title="Onboarding and field activity">
          <Table
            columns={["Activity", "Evidence", "Date"]}
            rows={history.map((e, i) => ({
              key: String(i),
              values: [e.kind, e.note, dateLabel(e.created_at)],
            }))}
          />
        </Panel>
      )}
    </WorkspaceFrame>
  );
}
