import type { ReactNode } from "react";
import { commissionAction } from "@/app/actions/commission";
import { PendingButton } from "@/components/commerce/pending-button";
import { translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";
import type { CommissionCommand } from "@/server/data/commissions";

export function Operation({
  id,
  type,
  locale,
  label,
  children,
  quiet = false,
}: {
  id: string;
  type: CommissionCommand["type"];
  locale: Locale;
  label: string;
  children?: ReactNode;
  quiet?: boolean;
}) {
  return (
    <form
      action={commissionAction.bind(null, id, type)}
      className="commission-operation"
    >
      {children}
      <PendingButton locale={locale} text={label} secondary={quiet} />
    </form>
  );
}

export function Confirm({ children }: { children: ReactNode }) {
  return (
    <label className="commerce-check">
      <input type="checkbox" name="confirms" required />
      {children}
    </label>
  );
}

export function Simulation({
  locale,
  good,
  bad,
}: {
  locale: Locale;
  good: string;
  bad: string;
}) {
  const t = translate(locale);
  return (
    <label className="editorial-field">
      {t("Simulation outcome", "अभ्यास परिणाम")}
      <select name="scenario">
        <option value="success">{good}</option>
        <option value="failure">{bad}</option>
      </select>
    </label>
  );
}

const labels: Record<string, readonly [string, string]> = {
  capacity: [
    "The maker’s enquiry capacity is full. Your draft is saved.",
    "कारीगर की क्षमता अभी पूरी है। आपका मसौदा सहेजा गया है।",
  ],
  draft: ["Draft", "मसौदा"],
  sent: ["Request sent", "अनुरोध भेजा गया"],
  interested: ["Maker interested", "कारीगर इच्छुक"],
  declined: ["Declined", "अस्वीकृत"],
  withdrawn: ["Withdrawn", "वापस लिया गया"],
  making: ["In production", "बन रही है"],
  ready: ["Ready to dispatch", "भेजने के लिए तैयार"],
  dispatched: ["Dispatch simulated", "भेजी गई · अभ्यास"],
  delivered: ["Delivery simulated", "पहुंच गई · अभ्यास"],
  pending: ["Pending", "बाकी"],
  queued: ["Queued", "कतार में"],
  prepared: ["Prepared", "तैयार"],
  failed: ["Failed", "असफल"],
  saved: ["Project updated.", "परियोजना अपडेट हुई।"],
  invalid: ["Check the details and try again.", "जानकारी जाँचकर फिर कोशिश करें।"],
  blocked: [
    "This action is unavailable at this stage.",
    "यह काम इस चरण में उपलब्ध नहीं है।",
  ],
  stale: [
    "This version is out of date. Review the current proposal or draft.",
    "यह संस्करण पुराना हो गया है। मौजूदा प्रस्ताव या मसौदा देखें।",
  ],
  "review-required": [
    "Maker reference review or translation confirmation is still required.",
    "संदर्भ या अनुवाद की पुष्टि अभी बाकी है।",
  ],
  "approval-required": [
    "The buyer and maker must approve this exact version.",
    "खरीदार और कारीगर दोनों इसी संस्करण को मंज़ूरी दें।",
  ],
  "delivery-pending": [
    "Complete or refund the visual-brief delivery before closing the project.",
    "परियोजना बंद करने से पहले दृश्य ब्रीफ़ की डिलीवरी या वापसी पूरी करें।",
  ],
  "operation-failed": [
    "The simulated handoff failed. Retry after reviewing the record.",
    "अभ्यास हस्तांतरण असफल रहा। रिकॉर्ड देखकर फिर कोशिश करें।",
  ],
  draft_saved: ["Brief saved for review", "ब्रीफ़ समीक्षा के लिए सहेजा गया"],
  brief_sent: ["Reviewed brief sent", "समीक्षित ब्रीफ़ भेजा गया"],
  fee_collected: [
    "Simulated visual-brief fee collected",
    "दृश्य ब्रीफ़ का अभ्यास शुल्क लिया गया",
  ],
  print_prepared: ["Print pack prepared", "प्रिंट पैक तैयार"],
  print_delivered: ["Print pack delivered", "प्रिंट पैक दिया गया"],
  print_failed: ["Visual-brief delivery failed", "दृश्य ब्रीफ़ की डिलीवरी असफल"],
  fee_refunded: [
    "Simulated visual-brief fee refunded",
    "दृश्य ब्रीफ़ का अभ्यास शुल्क वापस",
  ],
  link_issued: [
    "Scoped digital reference link issued",
    "निजी डिजिटल संदर्भ लिंक जारी",
  ],
  link_revoked: ["Digital reference link revoked", "डिजिटल संदर्भ लिंक रद्द"],
  references_reviewed: ["Maker reviewed the references", "कारीगर ने संदर्भ देखे"],
  maker_interested: ["Maker marked interested", "कारीगर ने रुचि जताई"],
  translation_held: [
    "Translation held for confirmation",
    "अनुवाद पुष्टि के लिए रुका",
  ],
  translation_concern: [
    "Translation concern raised",
    "अनुवाद पर सवाल उठाया गया",
  ],
  translation_confirmed: ["Sender confirmed wording", "प्रेषक ने शब्दों की पुष्टि की"],
  call_missed: ["Simulated call missed", "अभ्यास कॉल छूट गई"],
  call_queued: ["Simulated call queued", "अभ्यास कॉल कतार में"],
  call_heard: ["Maker reviewed call readout", "कारीगर ने कॉल विवरण देखा"],
  voice_received: [
    "Maker voice reply recorded",
    "कारीगर का आवाज़ वाला जवाब दर्ज",
  ],
  message_sent: ["Message sent", "संदेश भेजा गया"],
  draft_for_readback: [
    "Proposal draft ready for readback",
    "प्रस्ताव का मसौदा समीक्षा के लिए",
  ],
  proposal_issued: ["Proposal version issued", "प्रस्ताव का संस्करण जारी"],
  buyer_revision: ["Buyer requested a revision", "खरीदार ने बदलाव माँगा"],
  buyer_approved: ["Buyer approved version", "खरीदार ने संस्करण मंज़ूर किया"],
  maker_approved: ["Maker approved version", "कारीगर ने संस्करण मंज़ूर किया"],
  advance_declined: ["Simulated advance declined", "अभ्यास अग्रिम अस्वीकार"],
  advance_paid: ["Simulated advance recorded", "अभ्यास अग्रिम दर्ज"],
  progress_failed: ["Simulated handoff failed", "अभ्यास हस्तांतरण असफल"],
  help_open: ["Project Help request recorded", "परियोजना सहायता अनुरोध दर्ज"],
};

export function commissionLabel(locale: Locale, key: string) {
  const pair = labels[key];
  return pair ? translate(locale)(...pair) : key;
}
