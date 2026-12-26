import { redirect } from 'next/navigation';

export default async function ProductsRedirectPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect(`/${locale}/esp-bank/product`);
}
