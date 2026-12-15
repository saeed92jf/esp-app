// src/app/[locale]/dashboard/help/docs/page.tsx
import { redirect } from "next/navigation";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function HelpDocsRedirectPage({ params }: Props) {
  const { locale } = await params;
  redirect(`/${locale}/docs`);
}
