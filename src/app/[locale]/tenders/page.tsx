import { redirect } from "@/i18n/navigation";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function TendersIndexPage({ params }: Props) {
  const { locale } = await params;
  redirect({ href: "/tenders/new-quotation", locale });
}
