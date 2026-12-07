import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { VALID_FORMS_TABS, type FormsTab } from "@/modules/forms/types/forms.types";

type Props = {
  params: Promise<{ locale: string; tab: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, tab } = await params;
  const isFa = locale === "fa";

  const tabTitlesFa: Record<FormsTab, string> = {
    overview: "داشبورد فرم‌های سازمانی",
    library: "کتابخانه فرم‌ها و اسناد",
    submissions: "درخواست‌ها و ثبت فرم",
    approvals: "کارتابل تأییدات",
    archive: "آرشیو اسناد و مدارک",
    designer: "فرم‌ساز بصری",
    templates: "قالب‌های PDF و چاپ",
    settings: "دسته‌بندی و تنظیمات فرم‌ها",
  };

  const tabTitlesEn: Record<FormsTab, string> = {
    overview: "Forms Overview",
    library: "Form Library",
    submissions: "My Submissions",
    approvals: "Pending Approvals",
    archive: "Document Archive",
    designer: "Form Designer",
    templates: "PDF Templates",
    settings: "Categories & Settings",
  };

  const currentTab = (VALID_FORMS_TABS.includes(tab as FormsTab) ? tab : "overview") as FormsTab;
  const sectionTitle = isFa ? tabTitlesFa[currentTab] : tabTitlesEn[currentTab];

  return {
    title: isFa ? `${sectionTitle} | فرم‌های سازمانی | یورواسلات پارس` : `${sectionTitle} | ESP Forms | Euroslot Pars`,
  };
}

export default async function FormsTabPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return null;
}
