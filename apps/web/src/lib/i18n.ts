import type { SupportedLocale } from "@signalx-pro/shared";

export const messages: Record<SupportedLocale, Record<string, string>> = {
  en: {
    dashboard: "Dashboard",
    signals: "Signals",
    journal: "Journal",
    support: "Support",
    pricing: "Pricing",
    admin: "Admin",
    logout: "Logout",
    notifications: "Notifications",
    live: "Live",
    premium: "Premium",
  },
  hi: {
    dashboard: "डैशबोर्ड",
    signals: "सिग्नल",
    journal: "जर्नल",
    support: "सपोर्ट",
    pricing: "प्राइसिंग",
    admin: "एडमिन",
    logout: "लॉगआउट",
    notifications: "नोटिफिकेशन",
    live: "लाइव",
    premium: "प्रीमियम",
  },
  ar: {
    dashboard: "لوحة التحكم",
    signals: "الإشارات",
    journal: "السجل",
    support: "الدعم",
    pricing: "الأسعار",
    admin: "الإدارة",
    logout: "تسجيل الخروج",
    notifications: "الإشعارات",
    live: "مباشر",
    premium: "بريميوم",
  },
};

export function t(locale: SupportedLocale, key: string) {
  return messages[locale]?.[key] ?? messages.en[key] ?? key;
}

