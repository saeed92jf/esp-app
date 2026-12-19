'use client';

import * as React from 'react';
import { MagnifyingGlass } from '@phosphor-icons/react';
import { useLocale } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { HEADER_ICON_BUTTON_CLASS, HEADER_ICON_CLASS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { useGlobalSearch } from './GlobalSearchContext';

export function GlobalSearchTrigger({
  triggerClassName,
  iconClassName,
  isAuthenticated: isAuthenticatedProp,
}: {
  triggerClassName?: string;
  iconClassName?: string;
  isAuthenticated?: boolean;
}) {
  const { isOpen, isAuthenticated: ctxAuthed, openGlobalSearch } = useGlobalSearch();
  const locale = useLocale();
  const isFa = locale === 'fa';
  const isAuthenticated = isAuthenticatedProp ?? ctxAuthed;

  if (!isAuthenticated) return null;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => openGlobalSearch()}
            aria-label={isFa ? 'جستجوی سراسری (Ctrl+K)' : 'Global Search (Ctrl+K)'}
            className={cn(
              triggerClassName || HEADER_ICON_BUTTON_CLASS,
              isOpen && '!text-blue-600 dark:!text-blue-400 !bg-blue-600/10 dark:!bg-blue-400/15'
            )}
          >
            <MagnifyingGlass
              weight="duotone"
              className={cn(
                iconClassName || HEADER_ICON_CLASS,
                isOpen && '!text-blue-600 dark:!text-blue-400'
              )}
            />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={8}>
          {isFa ? 'جستجوی سراسری (Ctrl+K)' : 'Global Search (Ctrl+K)'}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
