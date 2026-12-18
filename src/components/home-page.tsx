import Link from 'next/link';
import { DocsPage } from 'fumadocs-ui/layouts/spacious/page';
import copy from '../../.generated/home.json';
import { contentLink, localPath, links, type Locale } from '@/lib/site';
import { HomeIcon } from './home-icons';

const categories = [
  { icon: 'ri:brain-line', href: '/memos_cloud/introduction/mem_production' },
  { icon: 'ri:file-cloud-fill', href: '/' + links.quickStart },
  { icon: 'ri:open-source-fill', href: '/open_source/getting_started/installation' },
  { icon: 'material-symbols:switch-access-3', href: '/mcp_agent/overview' },
  { icon: 'ant-design:api-filled', href: '/api_docs/start/overview' },
] as const;

export function HomePage({ locale }: { locale: Locale }) {
  const messages = copy[locale];
  return (
    <DocsPage className="docs-overview" full breadcrumb={{ enabled: false }} footer={{ enabled: false }}>
      <header className="docs-overview-hero">
        <h1>{messages.titlePrefix} <span className="text-fd-primary">MemOS</span>{messages.titleSuffix}</h1>
        <p>{messages.description}</p>
        <div className="docs-actions">
          <Link className="docs-action docs-action-primary" href={localPath(locale, links.quickStart)}>
            {messages.buttonText} <HomeIcon name="ri:arrow-right-line" size={20} />
          </Link>
          <Link className="docs-action" href={localPath(locale, 'mcp_agent/overview')}>
            {messages.openclawButton} <HomeIcon name="ri:arrow-right-line" size={20} />
          </Link>
        </div>
      </header>
      <ul className="docs-overview-cards">
        {categories.map(({ href, icon }, index) => {
          const item = messages.items[index];
          return (
            <li key={href}>
              <Link className="docs-overview-link" href={contentLink(href, locale)}>
                <article className="docs-overview-card">
                  <div className="docs-overview-illustration" aria-hidden="true">
                    <HomeIcon name={icon} size={40} />
                  </div>
                  <div className="docs-overview-card-copy">
                    <h2>{item.title}</h2>
                    <p>{item.description}</p>
                  </div>
                </article>
              </Link>
            </li>
          );
        })}
      </ul>
    </DocsPage>
  );
}
