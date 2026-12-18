import { DocPage, docMetadata, docParams, type DocProps } from '@/components/doc-page';

export const dynamicParams = false;
export const generateStaticParams = () => docParams('en');
export const generateMetadata = (props: DocProps) => docMetadata('en', props);

export default function Page(props: DocProps) {
  return <DocPage locale="en" {...props} />;
}
