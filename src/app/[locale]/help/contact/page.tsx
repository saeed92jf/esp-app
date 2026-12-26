import { getTranslations } from "next-intl/server";
import { Building, Factory, Envelope, Phone } from "@phosphor-icons/react/dist/ssr";

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Common" });
  const title = locale === "fa" ? "تماس با ما" : "Contact Us";
  return { title: `${title} | ${t("appName.lead")}` };
}

export default async function ContactPage(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  const isFa = locale === "fa";

  return (
    <div
      dir={isFa ? "rtl" : "ltr"}
      className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 lg:px-8"
    >
      <header className="mb-8 border-b border-border/60 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {isFa ? "تماس با ما" : "Contact Us"}
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {isFa
            ? "راه‌های ارتباطی با شرکت یورواسلات پارس."
            : "Get in touch with Euroslot Pars."}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <section className="rounded-xl border border-border/60 bg-card p-5">
          <div className="mb-2.5 flex items-center gap-2 text-foreground">
            <Building className="size-5 text-primary" />
            <h2 className="text-base font-semibold">
              {isFa ? "دفتر مرکزی" : "Headquarters"}
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {isFa
              ? "تهران، سعادت‌آباد، خیابان علامه جنوبی، خیابان ۳۲ شرقی (شهید قیصری)، پلاک ۲، واحد ۲ (کد پستی: ۱۹۹۷۸۱۶۱۵۴)"
              : "No. 2, Unit 2, 32nd St. (Gheisari), South Allameh Ave., Sa'adat Abad, Tehran | Postal Code: 1997816154"}
          </p>
          <div className="mt-3 space-y-1 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Phone className="size-4 shrink-0" />
              <span dir="ltr" className="font-mono">{isFa ? "۰۲۱-۸۸۶۸۶۹۴۲ الی ۳" : "+98 21 88686942-3"}</span>
            </div>
            <p className="text-xs text-muted-foreground/80">
              {isFa ? "فکس: ۰۲۱-۸۸۶۸۶۱۶۸" : "Fax: +98 21 88686168"}
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-border/60 bg-card p-5">
          <div className="mb-2.5 flex items-center gap-2 text-foreground">
            <Factory className="size-5 text-primary" />
            <h2 className="text-base font-semibold">
              {isFa ? "کارخانه" : "Factory"}
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {isFa
              ? "تهران، شهرک صنعتی پرند، میدان صنعت، بلوار صنعت، خیابان فرخنده، کوچه ارغوان، پلاک ۲"
              : "No. 2, Arghavan Alley, Farkhondeh St., San'at Blvd., Parand Industrial City, Tehran, Iran"}
          </p>
          <div className="mt-3 space-y-1 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Phone className="size-4 shrink-0" />
              <span dir="ltr" className="font-mono">{isFa ? "۰۲۱-۵۶۴۱۷۱۵۷ / ۰۲۱-۵۶۴۱۷۱۶۱" : "+98 21 56417157 / +98 21 56417161"}</span>
            </div>
            <p className="text-xs text-muted-foreground/80">
              {isFa ? "فکس: ۰۲۱-۵۶۴۱۷۰۵۲" : "Fax: +98 21 56417052"}
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-border/60 bg-card p-5 sm:col-span-2">
          <div className="mb-2.5 flex items-center gap-2 text-foreground">
            <Envelope className="size-5 text-primary" />
            <h2 className="text-base font-semibold">
              {isFa ? "ایمیل پشتیبانی" : "Support Email"}
            </h2>
          </div>
          <a
            href="mailto:info@euroslotpars.com"
            dir="ltr"
            className="inline-block text-sm font-medium text-primary hover:underline"
          >
            info@euroslotpars.com
          </a>
        </section>
      </div>
    </div>
  );
}
