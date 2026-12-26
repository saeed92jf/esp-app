import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { NAVIGATION } from "@/config/navigation";
import { ArrowSquareOut } from "@phosphor-icons/react/dist/ssr";

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Common" });
  const title = locale === "fa" ? "نقشه سایت" : "Sitemap";
  return { title: `${title} | ${t("appName.lead")}` };
}

export default async function SitemapPage(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  const isFa = locale === "fa";
  const tCategories = await getTranslations({ locale, namespace: "Menu.categories" });
  const tItems = await getTranslations({ locale, namespace: "Menu.items" });

  const usefulLinks = [
    { href: "/", label: isFa ? "صفحه اصلی" : "Home", external: false },
    { href: "/dashboard", label: isFa ? "داشبورد" : "Dashboard", external: false },
    { href: "/profile", label: isFa ? "پروفایل کاربری" : "Profile", external: false },
    { href: "/search", label: isFa ? "جستجو" : "Search", external: false },
    { href: "/admin", label: isFa ? "مدیریت سیستم" : "Admin", external: false },
    { href: "/privacy", label: isFa ? "حریم خصوصی" : "Privacy Policy", external: false },
    { href: "/terms", label: isFa ? "شرایط استفاده" : "Terms of Use", external: false },
    { href: "https://euroslotpars.com", label: isFa ? "وب‌سایت یورواسلات پارس" : "Euroslot Pars Website", external: true },
  ];

  return (
    <div
      dir={isFa ? "rtl" : "ltr"}
      className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8"
    >
      <header className="mb-8 border-b border-border/60 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {isFa ? "نقشه سایت" : "Sitemap"}
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {isFa
            ? "دسترسی سریع به بخش‌های اصلی سامانه و لینک‌های مفید."
            : "Quick access to site navigation and useful links."}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {NAVIGATION.map((group) => {
          const groupTitle = tCategories.has(group.labelKey)
            ? tCategories(group.labelKey)
            : group.labelKey;

          return (
            <section
              key={group.labelKey}
              className="rounded-xl border border-border/60 bg-card p-5"
            >
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                {group.href ? (
                  <Link href={group.href} className="transition-colors hover:text-primary">
                    {groupTitle}
                  </Link>
                ) : (
                  groupTitle
                )}
              </h2>
              <ul className="space-y-2">
                {group.items.map((item) => {
                  const label = tItems.has(item.labelKey)
                    ? tItems(item.labelKey)
                    : item.labelKey;
                  return (
                    <li key={`${item.labelKey}-${item.href}`}>
                      <Link
                        href={item.href}
                        className="text-sm text-muted-foreground transition-colors hover:text-primary"
                      >
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        <section className="rounded-xl border border-border/60 bg-card p-5">
          <h2 className="mb-3 text-sm font-semibold text-foreground">
            {isFa ? "لینک‌های مفید" : "Useful Links"}
          </h2>
          <ul className="space-y-2">
            {usefulLinks.map((link) => (
              <li key={link.href}>
                {link.external ? (
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    <span>{link.label}</span>
                    <ArrowSquareOut className="size-3.5 shrink-0 opacity-70" />
                  </a>
                ) : (
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
