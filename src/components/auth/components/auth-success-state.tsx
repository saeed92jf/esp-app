'use client';

import React from 'react';
import { motion } from 'motion/react';
import { Clock, Envelope as Mail } from "@phosphor-icons/react";
import { AnimatedSuccessCheck, cn } from '@core/ui';

export interface AuthSuccessStateProps {
  title: string;
  subtitle?: string;
  email?: string;
  emailLabel?: string;
  statusText?: string;
  statusLabel?: string;
  notice?: string;
  actions?: React.ReactNode;
  isFa?: boolean;
  size?: number;
  className?: string;
}

/**
 * Shared polished completion state for auth workflows (registration, password reset email,
 * password update) featuring the pulsing AnimatedSuccessCheck and cohesive bilingual typography.
 */
export function AuthSuccessState({
  title,
  subtitle,
  email,
  emailLabel,
  statusText,
  statusLabel,
  notice,
  actions,
  isFa = false,
  size = 92,
  className,
}: AuthSuccessStateProps): React.JSX.Element {
  const hasDetailsCard = Boolean(email || statusText || notice);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      dir={isFa ? 'rtl' : 'ltr'}
      className={cn(
        'flex flex-col items-center text-center space-y-4 py-1 font-sans',
        className
      )}
    >
      <AnimatedSuccessCheck size={size} className="my-1" />

      <div className="space-y-1.5 max-w-md mx-auto">
        <h2
          className={cn(
            'text-xl sm:text-[22px] font-bold text-foreground leading-snug',
            isFa ? 'tracking-normal' : 'tracking-tight'
          )}
        >
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {hasDetailsCard && (
        <div className="w-full rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] dark:bg-emerald-500/[0.08] p-4 space-y-2.5 text-start">
          {email && (
            <div className="flex items-center justify-between gap-3 flex-wrap">
              {emailLabel && (
                <span className="text-xs text-muted-foreground font-medium">
                  {emailLabel}
                </span>
              )}
              <span
                className="email-text font-sans text-xs sm:text-sm font-semibold text-foreground bg-background/85 dark:bg-background/60 border border-border/60 px-2.5 py-1 rounded-lg shadow-2xs"
                dir="ltr"
              >
                {email}
              </span>
            </div>
          )}

          {statusText && (
            <div
              className={cn(
                'flex items-center justify-between gap-3 flex-wrap',
                email && 'pt-2 border-t border-emerald-500/15'
              )}
            >
              {statusLabel && (
                <span className="text-xs text-muted-foreground font-medium">
                  {statusLabel}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                <Clock className="size-3.5 shrink-0" />
                <span>{statusText}</span>
              </span>
            </div>
          )}

          {notice && (
            <div
              className={cn(
                'flex items-start gap-2.5 text-xs text-muted-foreground leading-relaxed',
                (email || statusText) && 'pt-2.5 border-t border-emerald-500/15'
              )}
            >
              <Mail className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}
        </div>
      )}

      {actions && <div className="w-full space-y-2 pt-1">{actions}</div>}
    </motion.div>
  );
}
