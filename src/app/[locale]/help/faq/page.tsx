import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Common" });
  const title = locale === "fa" ? "سوالات متداول" : "FAQ";
  return { title: `${title} | ${t("appName.lead")}` };
}

const FAQS_FA = [
  {
    q: "چگونه وارد سامانه شوم یا رمز عبور خود را تغییر دهم؟",
    a: "با ایمیل سازمانی خود وارد شوید. برای تغییر رمز عبور می‌توانید از بخش پروفایل کاربری اقدام کنید یا در صورت فراموشی با واحد پشتیبانی تماس بگیرید.",
  },
  {
    q: "چگونه زبان یا تم (روشن/تاریک) را عوض کنم؟",
    a: "از دکمه‌های تغییر زبان و تم در نوار بالایی صفحه می‌توانید زبان فارسی/انگلیسی و حالت روشن یا تاریک را تنظیم کنید.",
  },
  {
    q: "چگونه مشتریان یا پروژه‌ها را سریع پیدا کنم؟",
    a: "از نوار جستجوی بالای صفحه یا از منوی اصلی بخش‌های مشتریان و پروژه‌ها استفاده کنید.",
  },
  {
    q: "اگر به بخش یا ماژولی دسترسی نداشته باشم چه کار کنم؟",
    a: "دسترسی‌ها بر اساس نقش کاربری توسط مدیر سیستم تعیین می‌شوند. برای درخواست دسترسی با واحد فناوری اطلاعات یا صفحه تماس با ما ارتباط بگیرید.",
  },
  {
    q: "آیا تغییرات اطلاعات مشتریان بلافاصله در سایر سامانه‌ها دیده می‌شود؟",
    a: "بله، اطلاعات مشتریان به‌صورت مشترک ذخیره می‌شود و هر تغییری بلافاصله در سامانه منعکس می‌گردد.",
  },
];

const FAQS_EN = [
  {
    q: "How do I sign in or change my password?",
    a: "Sign in with your corporate email address. You can update your password from your profile page, or contact support if you forgot it.",
  },
  {
    q: "How do I switch language or theme (light/dark)?",
    a: "Use the language and theme controls in the top header bar to switch between English/Persian and light or dark mode.",
  },
  {
    q: "How can I quickly find customers or projects?",
    a: "Use the global search bar in the header, or navigate directly to the Customers and Projects sections from the main menu.",
  },
  {
    q: "What should I do if I don't have access to a module?",
    a: "Module access is managed by system administrators based on your role. Please reach out via the Contact Us page to request access.",
  },
  {
    q: "Are customer updates immediately reflected across the platform?",
    a: "Yes. Customer records use a shared source of truth, so updates appear immediately.",
  },
];

export default async function FaqPage(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  const isFa = locale === "fa";
  const items = isFa ? FAQS_FA : FAQS_EN;

  return (
    <div
      dir={isFa ? "rtl" : "ltr"}
      className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 lg:px-8"
    >
      <header className="mb-8 border-b border-border/60 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {isFa ? "سوالات متداول" : "Frequently Asked Questions"}
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {isFa
            ? "پاسخ کوتاه به رایج‌ترین پرسش‌های کاربران."
            : "Quick answers to common questions."}
        </p>
      </header>

      <div className="space-y-4">
        {items.map((item, idx) => (
          <section
            key={idx}
            className="rounded-xl border border-border/60 bg-card p-5"
          >
            <h2 className="text-sm font-semibold text-foreground sm:text-base">
              {item.q}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {item.a}
            </p>
          </section>
        ))}
      </div>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        {isFa ? "پاسخ خود را پیدا نکردید؟ " : "Still have a question? "}
        <Link href="/help/contact" className="font-medium text-primary hover:underline">
          {isFa ? "تماس با ما" : "Contact Us"}
        </Link>
      </p>
    </div>
  );
}
