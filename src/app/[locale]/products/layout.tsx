import type { ReactNode } from 'react';

export default function ProductsLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-[calc(100vh-4rem)] w-full">{children}</div>;
}
