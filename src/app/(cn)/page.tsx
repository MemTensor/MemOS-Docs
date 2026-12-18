import { HomePage } from '@/components/home-page';
import { documentMetadata } from '@/lib/metadata';
import copy from '../../../.generated/home.json';

export const metadata = documentMetadata('cn', '', copy.cn.title, copy.cn.description);

export default function Page() {
  return <HomePage locale="cn" />;
}
