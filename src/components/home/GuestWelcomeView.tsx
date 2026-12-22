'use client';

import React, { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Check,
  Copy,
  Envelope,
  Headset,
  PaperPlaneRight,
  SignIn,
  UserPlus,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

export interface GuestWelcomeViewProps {
  loginHref?: string;
  registerHref: string;
  supportEmail?: string;
  loginLabel?: string;
  registerLabel?: string;
  className?: string;
}

export function GuestWelcomeView({
  loginHref = '/login',
  registerHref,
  supportEmail = 'ESP.Technical.Support@euroslotpars.com',
  loginLabel,
  registerLabel,
  className,
}: GuestWelcomeViewProps): React.JSX.Element {
  const t = useTranslations('Home.supportSection');
  const locale = useLocale();
  const isFa = locale === 'fa';
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(supportEmail);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={cn(
        'relative w-full max-w-xl mx-auto flex flex-col items-center justify-center px-4 select-none my-auto shrink-0 animate-in fade-in duration-150',
        className
      )}
    >
      <div className="w-full relative overflow-hidden rounded-2xl sm:rounded-3xl border border-border/80 bg-card/85 backdrop-blur-2xl p-6 sm:p-8 shadow-lg shadow-slate-950/5 dark:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.35)] text-center flex flex-col items-center gap-5">
        <div className="pointer-events-none absolute -top-16 start-1/2 -translate-x-1/2 w-64 h-32 rounded-full blur-3xl opacity-40 bg-gradient-to-b from-primary/30 to-cyan-500/10" />

        <div className="flex items-center justify-center pt-1">
          <Headset weight="fill" className="size-12 sm:size-14 text-primary shrink-0 drop-shadow-md" />
        </div>

        <div className="space-y-1.5 max-w-md">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
            {t('title')}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {t('description')}
          </p>
        </div>

        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-2.5 p-2 sm:p-2.5 rounded-2xl bg-muted/50 dark:bg-muted/20 border border-border/60">
          <div className="flex items-center gap-2.5 px-3 py-1 min-w-0">
            <Envelope className="size-4 text-primary shrink-0" />
            <span
              dir="ltr"
              className="font-sans text-xs sm:text-sm font-semibold text-foreground/90 select-all tracking-normal whitespace-nowrap truncate"
            >
              {supportEmail}
            </span>
          </div>

          <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCopyEmail}
              className={cn(
                'h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 transition-all duration-200 cursor-pointer shadow-none border-0',
                copied
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'hover:bg-muted text-foreground'
              )}
            >
              {copied ? (
                <>
                  <Check className="size-3.5 text-emerald-500" />
                  <span>{t('copied')}</span>
                </>
              ) : (
                <>
                  <Copy className="size-3.5" />
                  <span>{t('copyEmail')}</span>
                </>
              )}
            </Button>

            <Button
              asChild
              size="sm"
              className="h-8 px-3.5 rounded-xl text-xs font-semibold gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-200 cursor-pointer shadow-none border-0"
            >
              <a href={`mailto:${supportEmail}`}>
                <PaperPlaneRight className="size-3" />
                <span>{t('sendEmail')}</span>
              </a>
            </Button>
          </div>
        </div>

        <div className="fa-num inline-flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
          <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>{t('responseTime')}</span>
        </div>
      </div>

      <div className="mt-6 w-full flex flex-col items-center gap-3.5 text-center">
        <p className="text-xs sm:text-sm font-medium text-muted-foreground">
          {isFa
            ? 'برای دسترسی به سامانه و امکانات آن، وارد حساب کاربری خود شوید.'
            : 'Please sign in to your account to access the platform and its features.'}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 w-full sm:w-auto">
          <Button
            asChild
            variant="outline"
            className="w-full sm:w-auto h-10 px-6 rounded-full text-xs sm:text-sm font-medium gap-2"
          >
            <Link href={loginHref}>
              <SignIn className="size-4" />
              <span>{loginLabel ?? (isFa ? 'ورود' : 'Login')}</span>
            </Link>
          </Button>

          <Button
            asChild
            className="w-full sm:w-auto h-10 px-6 rounded-full text-xs sm:text-sm font-semibold gap-2 bg-foreground text-background hover:bg-foreground/90"
          >
            <Link href={registerHref}>
              <UserPlus className="size-4" />
              <span>{registerLabel ?? (isFa ? 'ساخت حساب کاربری' : 'Create Account')}</span>
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
