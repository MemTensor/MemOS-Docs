import { HomePage } from '@/components/home-page';
import { documentMetadata } from '@/lib/metadata';
import copy from '../../../.generated/home.json';

export const metadata = documentMetadata('en', '', copy.en.title, copy.en.description);

export default function Page() {
  return <HomePage locale="en" />;
}
