import { translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";

const labels: Record<string, readonly [string, string]> = {
  held: ["Reserved for checkout", "चेकआउट के लिए आरक्षित"],
  pending: ["Waiting for maker to confirm", "कारीगर की पुष्टि बाकी"],
  invited: ["Invited to pay", "भुगतान का निमंत्रण"],
  rejected: ["Declined by maker", "कारीगर ने मना किया"],
  expired: ["Window expired", "समय समाप्त"],
  released: ["Released", "आरक्षण या अनुरोध छोड़ा गया"],
  paid: ["Simulated payment accepted", "अभ्यास भुगतान स्वीकार"],
  preparing: ["Preparing the piece", "कृति तैयार हो रही है"],
  packed: ["Packed", "पैक हो गई"],
  dispatched: ["Dispatched · Simulated", "भेजी गई · अभ्यास"],
  delivered: ["Delivered · Simulated", "पहुंच गई · अभ्यास"],
  reserved: [
    "Store custody confirmed and piece reserved",
    "स्टोर की अभिरक्षा और आरक्षण की पुष्टि",
  ],
  slot_reserved: [
    "Maker’s committed slot reserved",
    "कारीगर का तय स्लॉट आरक्षित",
  ],
  requested: ["Request sent", "अनुरोध भेजा गया"],
  request_channels: [
    "Written request and telephone simulation queued",
    "लिखित अनुरोध और डेमो कॉल कतार में",
  ],
  callback_requested: ["Maker requested a callback", "कारीगर ने वापस कॉल माँगी"],
  maker_confirmed: [
    "Maker approved and invited payment",
    "कारीगर ने मंज़ूरी और भुगतान निमंत्रण दिया",
  ],
  maker_declined: ["Maker declined the request", "कारीगर ने अनुरोध ठुकराया"],
  payment_declined: ["Simulated payment declined", "डेमो भुगतान अस्वीकार"],
  fulfilment_failed: ["Simulated checkpoint failed", "डेमो चरण असफल"],
  change_requested: ["Configuration change requested", "विकल्प बदलने का अनुरोध"],
  change_maker_approved: [
    "Maker approved a revised specification",
    "कारीगर ने नए विवरण को मंज़ूरी दी",
  ],
  change_accepted: [
    "Buyer accepted revised terms",
    "खरीदार ने नई शर्तें स्वीकार कीं",
  ],
  change_declined: ["Maker declined the change", "कारीगर ने बदलाव ठुकराया"],
  change_withdrawn: [
    "Buyer withdrew the proposed change",
    "खरीदार ने बदलाव का अनुरोध वापस लिया",
  ],
  saved: ["Order updated.", "ऑर्डर अपडेट हो गया।"],
  blocked: [
    "This action is unavailable at the current stage. Review the order and try again.",
    "इस चरण में यह काम नहीं हो सकता। ऑर्डर देखकर फिर कोशिश करें।",
  ],
  declined: [
    "The simulated payment was declined. No funds moved.",
    "डेमो भुगतान अस्वीकार हुआ। कोई पैसा नहीं गया।",
  ],
  invalid: ["Review the fields and try again.", "जानकारी जाँच कर फिर कोशिश करें।"],
  "operation-failed": [
    "The simulated checkpoint failed. You can retry.",
    "डेमो चरण असफल रहा। फिर कोशिश कर सकते हैं।",
  ],
  "change-open": [
    "Resolve or withdraw the proposed change before continuing.",
    "आगे बढ़ने से पहले बदलाव पर फैसला करें या उसे वापस लें।",
  ],
};

export function statusLabel(locale: Locale, key: string) {
  const label = labels[key];
  return label ? translate(locale)(...label) : key;
}
