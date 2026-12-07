"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  conversationExamples,
  isMessageLanguage,
  messageLanguages,
} from "@/lib/message-language";
import type {
  MessageAction,
  OrderThread,
  ThreadMessage,
} from "@/server/data/order-communication";
import { ReadAloud, VoiceRecorder } from "./message-audio";
import { AudioPlayer } from "./audio-player";

const day = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "full",
  timeZone: "Asia/Kolkata",
});
const hour = new Intl.DateTimeFormat("en-IN", {
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});
const dateKey = (value: Date | string) => day.format(new Date(value));

function Message({
  message,
  thread,
  submit,
  busy,
}: {
  message: ThreadMessage;
  thread: OrderThread;
  busy: boolean;
  submit: (
    action: MessageAction,
    id: string,
    detail?: string,
  ) => Promise<boolean>;
}) {
  const [original, setOriginal] = useState(false);
  const translated =
    message.status === "translated" && Boolean(message.rendered);
  const useOriginal = original || !translated;
  const body = useOriginal ? message.body : message.rendered!;
  const language = useOriginal ? message.source : thread.record.language;
  const latest = message.relays.at(-1);
  const media = message.mime
    ? "/api/order-messages/" + thread.record.id + "/" + message.id
    : "";
  const formAction = async (
    event: FormEvent<HTMLFormElement>,
    type: MessageAction,
  ) => {
    event.preventDefault();
    const form = event.currentTarget;
    const detail = new FormData(form).get("detail");
    if (
      await submit(type, message.id, typeof detail === "string" ? detail : "")
    )
      form.reset();
  };
  return (
    <li className="message-row" data-own={message.own}>
      <article className="message-bubble">
        <div className="message-meta">
          <strong>{message.author}</strong>
          <time dateTime={new Date(message.created_at).toISOString()}>
            {hour.format(new Date(message.created_at))}
          </time>
        </div>
        <p
          className="message-body"
          lang={isMessageLanguage(language) ? language : undefined}
        >
          {body}
        </p>
        {media &&
          (message.mime?.startsWith("audio/") ? (
            <>
              <AudioPlayer src={media} />
              <small>
                Automatic transcription is unavailable. Any accompanying text
                was written by the sender.
              </small>
            </>
          ) : (
            <a href={media} target="_blank" rel="noreferrer">
              <Image
                src={media}
                width={312}
                height={230}
                unoptimized
                alt="Private image attached to this message"
              />
            </a>
          ))}
        <div className="message-status">
          {message.own && <span>{message.seen ? "Read" : "Sent"}</span>}
          {message.simulated && (
            <span>Simulated spoken reply · sample transcript</span>
          )}
          {translated && !useOriginal ? (
            <span>
              Sample translation · {messageLanguages[thread.record.language]}
            </span>
          ) : (
            !message.mime && (
              <span>
                Original ·{" "}
                {message.source === "und"
                  ? "Language undetermined"
                  : messageLanguages[message.source]}
              </span>
            )
          )}
          {!translated && message.status === "unavailable" && (
            <span>Translation unavailable</span>
          )}
          {message.status === "failed" && <span>Translation failed</span>}
          {(message.concern || !message.confirmation) &&
            (message.needs_confirmation || message.status === "review") && (
              <span>Confirm consequential wording before relying on it</span>
            )}
        </div>
        {message.concern && (
          <p className="message-note">Translation concern: {message.concern}</p>
        )}
        {message.confirmation && (
          <p className="message-note">
            Sender clarification: {message.confirmation}
          </p>
        )}
        <div className="message-actions">
          {translated && (
            <button
              type="button"
              className="message-text-button"
              onClick={() => setOriginal(!original)}
            >
              {useOriginal ? "Show translation" : "Show original"}
            </button>
          )}
          {!translated && message.status !== "original" && (
            <button
              type="button"
              className="message-text-button"
              disabled={busy}
              onClick={() => void submit("translate", message.id)}
            >
              Request translation
            </button>
          )}
          {isMessageLanguage(language) && (
            <ReadAloud text={body} language={language} />
          )}
          <details>
            <summary>
              {message.own ? "Clarify wording" : "Question translation"}
            </summary>
            <form
              onSubmit={(event) =>
                void formAction(event, message.own ? "confirm" : "concern")
              }
            >
              <label>
                {message.own
                  ? "Confirm or correct the wording"
                  : "What needs checking?"}
                <textarea name="detail" required maxLength={1200} />
              </label>
              <button className="message-button" disabled={busy}>
                {message.own ? "Record clarification" : "Send concern"}
              </button>
            </form>
          </details>
        </div>
        {thread.record.phone && message.own && !message.mime && (
          <details className="message-relay">
            <summary>Simulated phone delivery</summary>
            {message.relays.length > 0 && (
              <ol>
                {message.relays.map(
                  ({ attempt, state, rendered, language }) => (
                    <li key={attempt}>
                      Attempt {attempt} · {state}
                      {state !== "missed" && (
                        <>
                          <p>{rendered}</p>
                          {isMessageLanguage(language) && (
                            <ReadAloud text={rendered} language={language} />
                          )}
                        </>
                      )}
                    </li>
                  ),
                )}
              </ol>
            )}
            {(!latest || (latest.state === "missed" && latest.attempt < 3)) && (
              <form
                onSubmit={(event) =>
                  void formAction(event, latest ? "retry" : "relay")
                }
              >
                <label>
                  Simulated outcome{" "}
                  <select name="detail">
                    <option value="queued">Queue call</option>
                    <option value="missed">Missed call</option>
                  </select>
                </label>
                <button className="message-button" disabled={busy}>
                  {latest ? "Retry simulated call" : "Simulate outbound call"}
                </button>
              </form>
            )}
            {latest?.state === "queued" && (
              <button
                className="message-button"
                type="button"
                disabled={busy}
                onClick={() => void submit("respond", message.id)}
              >
                Simulate maker spoken reply
              </button>
            )}
          </details>
        )}
      </article>
    </li>
  );
}

export function OrderChat({
  initial,
  inbox,
}: {
  initial: OrderThread;
  inbox: string;
}) {
  const [thread, setThread] = useState(initial);
  const [older, setOlder] = useState<ThreadMessage[]>([]);
  const [before, setBefore] = useState(initial.earlier);
  const [file, setFile] = useState<File | null>(null);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [stale, setStale] = useState(false);
  const [preview, setPreview] = useState("");
  const timeline = useRef<HTMLOListElement>(null);
  const acknowledged = useRef("");
  const busyRef = useRef(false);
  const endpoint = "/api/order-messages/" + initial.record.id;
  const chooseFile = useCallback((next: File | null) => {
    setFile(next);
    setPreview(next ? URL.createObjectURL(next) : "");
  }, []);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const response = await fetch(endpoint, { cache: "no-store", signal });
        if (!response.ok) throw new Error();
        const next: OrderThread = await response.json();
        if (signal?.aborted) return;
        setThread(next);
        setStale(false);
        if (document.hidden) return;
        const tail = next.messages.at(-1)?.id;
        if (!tail || tail === acknowledged.current) return;
        const panel = timeline.current;
        if (
          acknowledged.current &&
          panel &&
          panel.scrollHeight - panel.scrollTop - panel.clientHeight > 100
        )
          return;
        const form = new FormData();
        form.set("action", "read");
        form.set("message", tail);
        const receipt = await fetch(endpoint, {
          method: "POST",
          body: form,
          signal,
        });
        if (receipt.ok && (await receipt.json()).ok)
          acknowledged.current = tail;
      } catch {
        if (!signal?.aborted) setStale(true);
      }
    },
    [endpoint],
  );
  useEffect(() => {
    const controller = new AbortController();
    const sync = () => {
      if (!document.hidden && !busyRef.current) void refresh(controller.signal);
    };
    sync();
    const timer = setInterval(sync, 4500);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [refresh]);
  const newest = thread.messages.at(-1)?.id;
  useEffect(() => {
    const panel = timeline.current;
    if (
      panel &&
      (!acknowledged.current ||
        panel.scrollHeight - panel.scrollTop - panel.clientHeight < 240)
    )
      panel.scrollTop = panel.scrollHeight;
  }, [newest]);
  const mutate = async (form: FormData, success: string) => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(endpoint, { method: "POST", body: form });
      if (!response.ok || !(await response.json()).ok)
        throw new Error(
          response.status === 413
            ? "The attachment exceeds 2 MB."
            : "This action could not be completed. Check the message, attachment or language and retry.",
        );
      await refresh();
      setNotice(success);
      return true;
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "The request failed. Try again.",
      );
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };
  const submit = async (action: MessageAction, id: string, detail = "") => {
    const form = new FormData();
    form.set("action", action);
    form.set("message", id);
    form.set("detail", detail);
    return mutate(form, "Conversation updated.");
  };
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim() && !file) return;
    const form = new FormData();
    form.set("action", "send");
    form.set("body", body);
    if (file) form.set("attachment", file);
    if (await mutate(form, "Message sent.")) {
      setBody("");
      chooseFile(null);
      if (timeline.current)
        timeline.current.scrollTop = timeline.current.scrollHeight;
    }
  }
  async function loadEarlier() {
    try {
      const response = await fetch(
        endpoint + "?before=" + encodeURIComponent(before ?? ""),
        { cache: "no-store" },
      );
      if (!response.ok) throw new Error();
      const page: OrderThread = await response.json();
      setOlder((current) => [...page.messages, ...current]);
      setBefore(page.earlier);
    } catch {
      setNotice("Earlier messages could not load. Try again.");
    }
  }
  const messages = [
    ...new Map(
      [...older, ...thread.messages].map((message) => [message.id, message]),
    ).values(),
  ];
  return (
    <section className="message-shell" aria-label="Order conversation">
      <header className="message-header">
        <Link href={inbox}>← Messages</Link>
        <div>
          {thread.record.art && (
            <Image
              src={thread.record.art}
              alt=""
              width={52}
              height={52}
              unoptimized
            />
          )}
          <div>
            <p>Order conversation</p>
            <h2>{thread.record.title}</h2>
            <span>
              {thread.record.role === "buyer"
                ? thread.record.maker
                : thread.record.buyer}
            </span>
          </div>
        </div>
        <details className="message-context">
          <summary>Order details</summary>
          <p>
            {thread.record.maker} · {thread.record.state}
          </p>
          <Link href={"/orders/" + thread.record.id}>Open order record</Link>
          <p>Use the order record to make or confirm changes.</p>
          <label>
            Message language{" "}
            <select
              value={thread.record.language}
              disabled={busy}
              onChange={(event) => {
                const form = new FormData();
                form.set("action", "language");
                form.set("language", event.target.value);
                void mutate(form, "Communication language saved.");
              }}
            >
              {Object.entries(messageLanguages).map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <p>
            Separate from the site language. Translation in this preview uses a
            limited sample phrasebook.
          </p>
        </details>
      </header>
      {stale && (
        <div className="message-sync" role="status">
          Updates are temporarily unavailable.{" "}
          <button onClick={() => void refresh()}>Retry</button>
        </div>
      )}
      <ol
        className="message-list"
        ref={timeline}
        onScroll={() => {
          const panel = timeline.current;
          if (
            panel &&
            panel.scrollHeight - panel.scrollTop - panel.clientHeight < 20 &&
            !document.hidden &&
            !busyRef.current
          )
            void refresh();
        }}
      >
        {before && (
          <li className="message-day">
            <button
              className="message-button"
              onClick={() => void loadEarlier()}
            >
              Earlier messages
            </button>
          </li>
        )}
        {!messages.length && (
          <li className="message-day">
            No messages yet. Start the conversation below.
          </li>
        )}
        {messages.map((message, index) => (
          <MessageGroup
            key={message.id}
            showDay={
              index === 0 ||
              dateKey(message.created_at) !==
                dateKey(messages[index - 1].created_at)
            }
            message={message}
            thread={thread}
            submit={submit}
            busy={busy}
          />
        ))}
      </ol>
      <form className="message-composer" onSubmit={(event) => void send(event)}>
        {file && (
          <div className="message-attachment-preview">
            <p>{file.name} · private attachment</p>
            {file.type.startsWith("audio/") && preview && (
              <AudioPlayer src={preview} />
            )}
            <button
              type="button"
              className="message-text-button"
              onClick={() => chooseFile(null)}
            >
              Remove attachment
            </button>
          </div>
        )}
        <label htmlFor="order-chat-input">Message</label>
        <textarea
          id="order-chat-input"
          placeholder="Write in your own words…"
          value={body}
          disabled={busy}
          maxLength={1200}
          rows={3}
          onChange={(event) => setBody(event.target.value)}
        />
        <div className="message-compose-actions">
          <label className="message-file">
            Attach image or audio
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,audio/webm,audio/ogg,audio/mp4,audio/wav"
              onChange={(event) => {
                const chosen = event.target.files?.[0];
                if (chosen) {
                  if (chosen.size > 2097152)
                    setNotice("The attachment exceeds 2 MB.");
                  else chooseFile(chosen);
                }
                event.target.value = "";
              }}
            />
          </label>
          <VoiceRecorder disabled={busy} onRecording={chooseFile} />
          <button
            className="message-button message-primary"
            disabled={busy || (!body.trim() && !file)}
          >
            {busy ? "Working…" : "Send message"}
          </button>
        </div>
        <details className="message-samples">
          <summary>Try supported sample phrases</summary>
          {Object.entries(
            conversationExamples[thread.record.role === "buyer" ? 0 : 1],
          ).map(([code, phrase]) => (
            <button
              type="button"
              className="message-text-button"
              key={code}
              onClick={() => setBody(phrase)}
            >
              {messageLanguages[code as keyof typeof messageLanguages]} ·{" "}
              {phrase}
            </button>
          ))}
        </details>
        <p role="status" className="message-composer-status">
          {notice}
        </p>
      </form>
    </section>
  );
}
function MessageGroup({
  showDay,
  message,
  ...props
}: {
  showDay: boolean;
  message: ThreadMessage;
  thread: OrderThread;
  busy: boolean;
  submit: (
    action: MessageAction,
    id: string,
    detail?: string,
  ) => Promise<boolean>;
}) {
  return (
    <>
      {showDay && (
        <li className="message-day">{dateKey(message.created_at)}</li>
      )}
      <Message message={message} {...props} />
    </>
  );
}
