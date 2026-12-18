import type { ReactNode } from 'react';
import { SiteDocument } from '@/components/site-layout';
import { basePath } from '@/lib/site';
import '../site.css';

export const metadata = { icons: { icon: basePath + '/icon.svg' } };

export default function Layout({ children }: { children: ReactNode }) {
  return <SiteDocument locale="en">{children}</SiteDocument>;
}
