import { redirect } from "next/navigation";

export default async function LegacyNewQuotationRedirect({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect(`/${locale}/tenders/new-indent`);
}
