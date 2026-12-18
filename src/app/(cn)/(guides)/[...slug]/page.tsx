import { DocPage, docMetadata, docParams, type DocProps } from '@/components/doc-page';

export const dynamicParams = false;
export const generateStaticParams = () => docParams('cn');
export const generateMetadata = (props: DocProps) => docMetadata('cn', props);

export default function Page(props: DocProps) {
  return <DocPage locale="cn" {...props} />;
}
