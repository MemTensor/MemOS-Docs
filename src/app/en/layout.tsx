import type { ReactNode } from 'react';
import { SiteDocument } from '@/components/site-layout';
import { siteMetadata } from '@/lib/metadata';
import '../site.css';

export const metadata = siteMetadata;

export default function Layout({ children }: { children: ReactNode }) {
  return <SiteDocument locale="en">{children}</SiteDocument>;
}
