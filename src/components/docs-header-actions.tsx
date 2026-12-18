'use client';

import { LayoutDashboard, MessageCircle, PanelLeft, QrCode, Sparkles } from 'lucide-react';
import { useTheme } from 'next-themes';
import { SidebarTrigger } from 'fumadocs-ui/components/sidebar/base';
import { buttonVariants } from 'fumadocs-ui/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from 'fumadocs-ui/components/ui/popover';
import { useI18n } from 'fumadocs-ui/contexts/i18n';
import { LinkItem } from 'fumadocs-ui/layouts/shared';
import { useSpaciousLayout } from 'fumadocs-ui/layouts/spacious';
import type { ComponentProps } from 'react';
import cnCopy from '../messages/cn.json';
import enCopy from '../messages/en.json';

const iconButton = buttonVariants({ variant: 'ghost', size: 'icon-sm', className: 'min-h-8 min-w-8 text-fd-muted-foreground' });

export function DocsLanguageToggle() {
  const { locale, onChange } = useI18n();
  const label = (locale === 'cn' ? cnCopy : enCopy).header.switchLanguage;
  const targetLocale = locale === 'cn' ? 'en' : 'cn';

  return (
    <button type="button" aria-label={label} className={iconButton} onClick={() => onChange?.(targetLocale)}>
      <svg className="size-4!" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M5,15L5,17C4.99967,18.0466,5.8063199999999995,18.9165,6.85,18.995L7,19L10,19L10,21L7,21C4.79086,21,3,19.2091,3,17L3,15L5,15ZM18,10L22.4,21L20.245,21L19.044,18L14.954,18L13.755,21L11.601,21L16,10L18,10ZM17,12.885L15.753,16L18.245,16L17,12.885ZM8,2L8,4L12,4L12,11L8,11L8,14L6,14L6,11L2,11L2,4L6,4L6,2L8,2ZM17,3C19.2091,3,21,4.79086,21,7L21,9L19,9L19,7C19,5.89543,18.1046,5,17,5L14,5L14,3L17,3ZM6,6L4,6L4,9L6,9L6,6ZM10,6L8,6L8,9L10,9L10,6Z" />
      </svg>
    </button>
  );
}

export function DocsThemeToggle({ className }: ComponentProps<'div'>) {
  const { locale } = useI18n();
  const { resolvedTheme, systemTheme, setTheme } = useTheme();
  const label = (locale === 'cn' ? cnCopy : enCopy).header.toggleColorMode;

  function toggleTheme() {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    setTheme(next === systemTheme ? 'system' : next);
  }

  return (
    <button
      type="button"
      aria-label={label}
      className={buttonVariants({ variant: 'ghost', size: 'icon-sm', className: `size-8 shrink-0 text-fd-muted-foreground ${className ?? ''}` })}
      onClick={toggleTheme}
    >
      <svg className="size-4! [.dark_&]:hidden" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M10 7a7 7 0 0 0 12 4.9v.1c0 5.523-4.477 10-10 10S2 17.523 2 12S6.477 2 12 2h.1A6.98 6.98 0 0 0 10 7m-6 5a8 8 0 0 0 15.062 3.762A9 9 0 0 1 8.238 4.938A8 8 0 0 0 4 12" />
      </svg>
      <svg className="hidden size-4! [.dark_&]:block" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 18a6 6 0 1 1 0-12a6 6 0 0 1 0 12m0-2a4 4 0 1 0 0-8a4 4 0 0 0 0 8M11 1h2v3h-2zm0 19h2v3h-2zM3.515 4.929l1.414-1.414L7.05 5.636L5.636 7.05zM16.95 18.364l1.414-1.414l2.121 2.121l-1.414 1.414zm2.121-14.85l1.414 1.415l-2.121 2.121l-1.414-1.414zM5.636 16.95l1.414 1.414l-2.121 2.121l-1.414-1.414zM23 11v2h-3v-2zM4 11v2H1v-2z" />
      </svg>
    </button>
  );
}

function DashboardLink() {
  const { navItems } = useSpaciousLayout();
  const dashboard = navItems.find((item) => item.type === 'button');
  if (!dashboard) return null;

  return (
    <LinkItem
      item={dashboard}
      className={buttonVariants({
        className: 'min-h-8 min-w-8 shrink-0 gap-1.5 whitespace-nowrap border border-fd-primary/20 bg-fd-primary/5 px-2 py-1.5 text-fd-primary hover:border-fd-primary/35 hover:bg-fd-primary/10',
      })}
    >
      <LayoutDashboard aria-hidden className="size-4" />
      <span className="sr-only @min-[36rem]:not-sr-only">{dashboard.text}</span>
    </LinkItem>
  );
}

function CommunityQr() {
  const { locale } = useI18n();
  const { button, title, wechat } = (locale === 'cn' ? cnCopy : enCopy).header.community;
  const communities = [
    { name: wechat, image: 'https://cdn.memtensor.com.cn/img/qrcode-wechat_compressed.png' },
    { name: 'Discord', image: 'https://statics.memtensor.com.cn/landing-v2/qrcode-discord-v2.webp' },
  ];

  return (
    <Popover>
      <PopoverTrigger className={iconButton} aria-label={button} title={button}>
        <QrCode aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} aria-label={title} className="w-64 max-w-[calc(100vw-1rem)] bg-fd-popover p-4">
        <p className="mb-3 text-center font-medium">{title}</p>
        <div className="grid grid-cols-2 gap-3">
          {communities.map(({ name, image }) => (
            <figure key={name} className="flex flex-col items-center gap-2">
              <img src={image} alt="" width={104} height={104} className="aspect-square max-w-full rounded bg-white object-contain" />
              <figcaption className="text-xs text-fd-muted-foreground">{name}</figcaption>
            </figure>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function DocsHeaderActions({ className, ...props }: ComponentProps<'div'>) {
  const { slots, menuItems, props: { aiChat } } = useSpaciousLayout();

  return (
    <div className={`flex shrink-0 items-center gap-1 rounded-lg bg-fd-background ${className ?? ''}`} {...props}>
      <div className="me-1 flex items-center gap-2 empty:hidden after:h-4 after:w-px after:bg-fd-border after:content-['']">
        <DashboardLink />
      </div>
      {aiChat && !aiChat.open && (
        <button type="button" className={`${iconButton} gap-1.5`} onClick={() => aiChat.onOpenChange(true)}>
          <MessageCircle aria-hidden />
          <span className="sr-only @min-[36rem]:not-sr-only">Ask AI</span>
        </button>
      )}
      {slots.languageSelect && <slots.languageSelect.root />}
      {menuItems.map((item) => item.type === 'icon' && (
        <LinkItem key={item.url} item={item} aria-label={item.label} className={iconButton}>
          {item.icon}
        </LinkItem>
      ))}
      {slots.themeSwitch && <slots.themeSwitch />}
      <CommunityQr />
    </div>
  );
}

export function DocsMobileHeader({ className, ...props }: ComponentProps<'header'>) {
  const { slots, props: { aiChat } } = useSpaciousLayout();

  return (
    <header
      id="nd-subnav"
      className={`sticky top-(--fd-banner-height,0px) z-30 [grid-area:header] flex h-(--fd-header-height) items-center bg-fd-card ps-4 pe-2.5 md:hidden ${className ?? ''}`}
      {...props}
    >
      <slots.navTitle className="me-auto inline-flex min-w-0 items-center gap-2.5 font-semibold" />
      <DashboardLink />
      {aiChat && (
        <button
          type="button"
          className={iconButton}
          aria-label="Ask AI"
          aria-expanded={aiChat.open}
          onClick={() => aiChat.onOpenChange(!aiChat.open)}
        >
          <Sparkles aria-hidden />
        </button>
      )}
      <CommunityQr />
      {slots.searchTrigger && <slots.searchTrigger.sm hideIfDisabled className="p-2" />}
      <SidebarTrigger className={iconButton}>
        <PanelLeft aria-hidden />
      </SidebarTrigger>
    </header>
  );
}
