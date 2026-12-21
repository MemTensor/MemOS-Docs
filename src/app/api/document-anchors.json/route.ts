import { createDocumentAnchorTranslations } from '@/lib/document-anchors';

export const dynamic = 'force-static';

export async function GET() {
  return Response.json(await createDocumentAnchorTranslations());
}
