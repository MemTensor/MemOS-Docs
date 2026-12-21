import { HomePage } from '@/components/home-page';
import { documentMetadata } from '@/lib/metadata';
import copy from '../../../.generated/home.json';

export const metadata = documentMetadata('en', '', { ...copy.en, description: copy.en.seoDescription });

export default function Page() {
  return <HomePage locale="en" />;
}
