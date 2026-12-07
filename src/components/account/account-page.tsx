import Link from "next/link";
import {
  authenticate,
  changePassword,
  createAccount,
  recoverAccount,
} from "@/app/actions/account";
import { copy } from "@/lib/i18n";
import { purchaseAccountPath, purchaseReturn } from "@/lib/purchase-return";
import { getLocale } from "@/server/i18n/preference";

type Page = "sign-in" | "register" | "recover" | "reset";
const labels = {
  en: {
    name: "Name",
    email: "Email",
    password: "Password",
    mobile: "Mobile (optional)",
    reset: "Set a new password",
    send: "Request recovery",
    invalid: "Check your details and try again.",
    requested:
      "If there is an account for that address, a reset link is queued in the local recovery inbox.",
    completed: "Password updated. Sign in with your new password.",
    passwordHint: "Use 12 to 128 characters.",
    resetInvalid: "This recovery link could not be used. Request a new link.",
  },
  hi: {
    name: "नाम",
    email: "ईमेल",
    password: "पासवर्ड",
    mobile: "मोबाइल (वैकल्पिक)",
    reset: "नया पासवर्ड बनाएँ",
    send: "पासवर्ड वापस पाने का अनुरोध करें",
    invalid: "अपनी जानकारी जाँचें और फिर कोशिश करें।",
    requested:
      "यदि इस ईमेल पर कोई खाता है, तो लिंक स्थानीय अभ्यास इनबॉक्स में रखा गया है।",
    completed: "पासवर्ड बदल गया। नए पासवर्ड से साइन इन करें।",
    passwordHint: "12 से 128 अक्षर इस्तेमाल करें।",
    resetInvalid: "यह लिंक इस्तेमाल नहीं हो सका। नया लिंक माँगें।",
  },
};

export type AccountQuery = Promise<{
  status?: string;
  next?: string | string[];
}>;

export async function AccountPage({
  page,
  status,
  token,
  returnTo,
}: {
  page: Page;
  status?: string;
  token?: string;
  returnTo?: string | string[];
}) {
  const locale = await getLocale();
  const t = labels[locale];
  const sections = copy[locale].sections;
  const nextPurchase = purchaseReturn(returnTo);
  const title = page === "reset" ? t.reset : sections[page].title;
  const action =
    page === "register"
      ? createAccount
      : page === "recover"
        ? recoverAccount
        : page === "reset"
          ? changePassword.bind(null, token ?? "")
          : authenticate;
  const feedback =
    status === "invalid"
      ? page === "recover"
        ? t.resetInvalid
        : t.invalid
      : status === "requested"
        ? t.requested
        : status === "reset"
          ? t.completed
          : undefined;

  return (
    <section className="site-width access-page">
      <h1>{title}</h1>
      {page !== "reset" && (
        <p className="section-intro">{sections[page].description}</p>
      )}
      {feedback && (
        <p
          className="access-feedback"
          role={status === "invalid" ? "alert" : "status"}
        >
          {feedback}
        </p>
      )}
      <form className="access-form" action={action}>
        {nextPurchase && (page === "sign-in" || page === "register") && (
          <input type="hidden" name="next" value={nextPurchase} />
        )}
        {page === "register" && (
          <label>
            {t.name}
            <input name="name" autoComplete="name" maxLength={100} required />
          </label>
        )}
        {page !== "reset" && (
          <label>
            {t.email}
            <input
              name="email"
              type="email"
              autoComplete={page === "sign-in" ? "username" : "email"}
              maxLength={254}
              required
            />
          </label>
        )}
        {page === "register" && (
          <label>
            {t.mobile}
            <input name="mobile" type="tel" autoComplete="tel" maxLength={32} />
          </label>
        )}
        {page !== "recover" && (
          <label>
            {t.password}
            <input
              name="password"
              type="password"
              autoComplete={
                page === "sign-in" ? "current-password" : "new-password"
              }
              minLength={page === "sign-in" ? undefined : 12}
              maxLength={128}
              required
              aria-describedby={
                page === "sign-in" ? undefined : "password-hint"
              }
            />
          </label>
        )}
        {(page === "register" || page === "reset") && (
          <p id="password-hint" className="access-hint">
            {t.passwordHint}
          </p>
        )}
        <button className="button-link">
          {page === "recover" ? t.send : title}
        </button>
      </form>
      <ul className="account-links">
        {(page === "sign-in"
          ? (["register", "recover"] as const)
          : (["sign-in"] as const)
        ).map((next) => (
          <li key={next}>
            <Link
              href={
                next === "recover"
                  ? "/recover"
                  : purchaseAccountPath(next, nextPurchase)
              }
            >
              {sections[next].title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
