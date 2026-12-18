'use client';

import { createCodeUsageGeneratorRegistry } from 'fumadocs-openapi/requests/generators';
import { createOpenAPIPage, type OpenAPIPageProps_Spec } from 'fumadocs-openapi/ui';

const OpenAPIPage = createOpenAPIPage({ playground: { enabled: false } });
const OpenAPIPageWithExamples = createOpenAPIPage({
  playground: { enabled: false },
  codeUsages: createCodeUsageGeneratorRegistry(),
});

export function ApiOperation({ curated, ...props }: OpenAPIPageProps_Spec & { curated?: boolean }) {
  const Template = curated ? OpenAPIPageWithExamples : OpenAPIPage;
  return <Template {...props} />;
}
