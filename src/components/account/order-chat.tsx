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
import { translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";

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
  providerProcessing,
}: {
  message: ThreadMessage;
  thread: OrderThread;
  busy: boolean;
  providerProcessing: boolean;
  submit: (
    action: MessageAction | "process-provider",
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
              {message.transcript ? (
                <details>
                  <summary>Recording transcript</summary>
                  <p
                    lang={
                      message.transcript.language === "und"
                        ? undefined
                        : message.transcript.language
                    }
                  >
                    {message.transcript.original}
                  </p>
                  {message.transcript.rendered && !message.concern && (
                    <>
                      <p lang={thread.record.language}>
                        {message.transcript.rendered}
                      </p>
                      <ReadAloud
                        text={message.transcript.rendered}
                        language={thread.record.language}
                      />
                    </>
                  )}
                  {message.transcript.held && (
                    <p>
                      Review consequential wording before relying on this
                      transcript.
                    </p>
                  )}
                </details>
              ) : (
                <small>
                  {providerProcessing
                    ? "There is no transcript yet. The recording is private."
                    : "Automatic transcription is unavailable. Any accompanying text was written by the sender."}
                </small>
              )}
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
              {message.provider === "sample-phrasebook"
                ? "Sample translation"
                : "Provider translation"}{" "}
              · {messageLanguages[thread.record.language]}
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
          {message.inference === "pending" && <span>Processing requested</span>}
          {message.inference === "failed" && (
            <span>Processing failed. The original is available.</span>
          )}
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
          {providerProcessing &&
            message.own &&
            (!message.mime || message.mime.startsWith("audio/")) && (
              <details>
                <summary>
                  {message.mime
                    ? "Request a transcript"
                    : "Translate for recipient"}
                </summary>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    const consent =
                      new FormData(event.currentTarget).get("consent") === "1";
                    if (consent)
                      void submit("process-provider", message.id, "1");
                  }}
                >
                  <label>
                    <input type="checkbox" name="consent" value="1" required />{" "}
                    Allow OpenAI to process this{" "}
                    {message.mime ? "recording" : "message"}.
                  </label>
                  <button className="message-button" disabled={busy}>
                    Request processing
                  </button>
                </form>
              </details>
            )}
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
                  ({ attempt, state, rendered, language, delivery }) => (
                    <li key={attempt}>
                      Attempt {attempt} · {state}
                      {delivery && delivery !== state && <> · {delivery}</>}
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
  providerProcessing = false,
  locale = "en",
}: {
  initial: OrderThread;
  inbox: string;
  providerProcessing?: boolean;
  locale?: Locale;
}) {
  const t = translate(locale);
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
  const submit = async (
    action: MessageAction | "process-provider",
    id: string,
    detail = "",
  ) => {
    const form = new FormData();
    form.set("action", action);
    form.set("message", id);
    form.set("detail", detail);
    if (action === "process-provider") form.set("consent", detail);
    return mutate(form, t("Conversation updated.", "बातचीत अपडेट हो गई।"));
  };
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim() && !file) return;
    const composer = event.currentTarget;
    const form = new FormData();
    form.set("action", "send");
    form.set("body", body);
    if (file) form.set("attachment", file);
    if (new FormData(composer).get("consent") === "1") form.set("consent", "1");
    if (await mutate(form, t("Message sent.", "संदेश भेज दिया गया।"))) {
      setBody("");
      chooseFile(null);
      composer.reset();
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
      setNotice(
        t(
          "Earlier messages could not load. Try again.",
          "पुराने संदेश नहीं खुल सके। फिर से कोशिश करें।",
        ),
      );
    }
  }
  const messages = [
    ...new Map(
      [...older, ...thread.messages].map((message) => [message.id, message]),
    ).values(),
  ];
  return (
    <section
      className="message-shell"
      aria-label={t("Order conversation", "ऑर्डर की बातचीत")}
    >
      <header className="message-header">
        <Link href={inbox}>← {t("Messages", "संदेश")}</Link>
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
            <p>{t("Order conversation", "ऑर्डर की बातचीत")}</p>
            <h2>{thread.record.title}</h2>
            <span>
              {thread.record.role === "buyer"
                ? thread.record.maker
                : thread.record.buyer}
            </span>
          </div>
        </div>
        <details className="message-context">
          <summary>{t("Order details", "ऑर्डर का विवरण")}</summary>
          <p>
            {thread.record.maker} · {thread.record.state}
          </p>
          <Link href={"/orders/" + thread.record.id}>
            {t("Open order record", "ऑर्डर का पृष्ठ खोलें")}
          </Link>
          <p>
            {t(
              "Use the order record to make or confirm changes.",
              "बदलाव करने या उनकी पुष्टि करने के लिए ऑर्डर का पृष्ठ खोलें।",
            )}
          </p>
          <label>
            {t("Message language", "संदेश की भाषा")}{" "}
            <select
              value={thread.record.language}
              disabled={busy}
              onChange={(event) => {
                const form = new FormData();
                form.set("action", "language");
                form.set("language", event.target.value);
                void mutate(
                  form,
                  t(
                    "Communication language saved.",
                    "बातचीत की भाषा सहेज ली गई।",
                  ),
                );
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
            {providerProcessing
              ? t(
                  "Separate from the site language. Choose whether to send a message to the configured language provider.",
                  "यह वेबसाइट की भाषा से अलग है। आप चुन सकते हैं कि कौन-सा संदेश भाषा सेवा को भेजना है।",
                )
              : t(
                  "Separate from the site language. Translation in this preview uses a limited sample phrasebook.",
                  "यह वेबसाइट की भाषा से अलग है। इस पूर्वावलोकन में सीमित उदाहरणों का अनुवाद उपलब्ध है।",
                )}
          </p>
        </details>
      </header>
      {stale && (
        <div className="message-sync" role="status">
          {t("Updates are temporarily unavailable.", "नए संदेश अभी उपलब्ध नहीं हैं।")}{" "}
          <button onClick={() => void refresh()}>
            {t("Retry", "फिर कोशिश करें")}
          </button>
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
              {t("Earlier messages", "पुराने संदेश")}
            </button>
          </li>
        )}
        {!messages.length && (
          <li className="message-day">
            {t(
              "No messages yet. Start the conversation below.",
              "अभी कोई संदेश नहीं है। नीचे से बातचीत शुरू करें।",
            )}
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
            providerProcessing={providerProcessing}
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
        <label htmlFor="order-chat-input">{t("Message", "संदेश")}</label>
        <textarea
          id="order-chat-input"
          placeholder={t("Write in your own words…", "अपने शब्दों में लिखें…")}
          value={body}
          disabled={busy}
          maxLength={1200}
          rows={3}
          onChange={(event) => setBody(event.target.value)}
        />
        {providerProcessing && (!file || file.type.startsWith("audio/")) && (
          <label className="message-processing-consent">
            <input type="checkbox" name="consent" value="1" disabled={busy} />{" "}
            {t(
              "Allow OpenAI to process this message or recording when I send it.",
              "संदेश या रिकॉर्डिंग भेजते समय OpenAI को इसे संसाधित करने की अनुमति दें।",
            )}
          </label>
        )}
        <div className="message-compose-actions">
          <label className="message-file">
            {t("Attach image or audio", "चित्र या ऑडियो जोड़ें")}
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
  providerProcessing: boolean;
  submit: (
    action: MessageAction | "process-provider",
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
