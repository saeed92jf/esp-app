"use client";
import * as React from "react";
import { createPortal } from "react-dom";
import { CaretDown as ChevronDown, Plus } from "@phosphor-icons/react";
import { useTranslations, useLocale } from "next-intl";
import { cn } from "@/lib/utils";
import { smartMatchesStrings } from "@/core/search/search-engine";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export interface ComboboxOption {
  value: string;
  label: string;
  triggerLabel?: string;
  searchTerms?: string[];
  icon?: React.ReactNode;
  disabled?: boolean;
  hint?: string;
  hintClassName?: string;
  /** Optional category/department heading used to group options visually */
  group?: string;
}

export const COMBOBOX_SEARCH_THRESHOLD = 10;

export interface ComboboxProps {
  options: ComboboxOption[];
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  className?: string;
  triggerClassName?: string;
  popoverClassName?: string;
  hintClassName?: string;
  showSearch?: boolean;
  searchThreshold?: number;
  disabled?: boolean;
  /**
   * Visual variant of the combobox trigger:
   * - "outline" (default): standard rounded boxed button
   * - "underline": flat bottom-border only style matching profile and form inputs
   * - "ghost": borderless button
   * - "unstyled": neutral container allowing full custom styling
   */
  variant?: "outline" | "underline" | "ghost" | "unstyled";
  /**
   * Size presets for the combobox trigger (used mainly with "outline" and "ghost")
   */
  size?: "xs" | "sm" | "md" | "default" | "lg";
  /**
   * Whether the trigger stretches to full container width (default: true).
   * Set to false for compact inline filters or toolbar controls.
   */
  fullWidth?: boolean;
  /**
   * Optional explicit text direction override (defaults to current locale direction)
   */
  dir?: "rtl" | "ltr";
  /**
   * Popover alignment relative to trigger
   */
  align?: "start" | "center" | "end";
  /**
   * Popover side offset in pixels
   */
  sideOffset?: number;
  /**
   * Whether to clear value when selecting the currently selected item (default: true)
   */
  allowClear?: boolean;
  /**
   * Accessible ID for label binding
   */
  id?: string;
  /**
   * Allow user to create / select a custom value typed into the search box
   */
  creatable?: boolean;
  /**
   * Whether the popover behaves as a modal (default: true).
   * Ensures seamless interaction when nested inside Dialogs or Modals.
   */
  modal?: boolean;
  /**
   * Custom render function for trigger content
   */
  renderTrigger?: (selected: ComboboxOption | undefined, open: boolean) => React.ReactNode;
}

const sizeClasses: Record<"xs" | "sm" | "md" | "default" | "lg", string> = {
  xs: "h-7 text-xs px-2",
  sm: "h-8 text-xs px-2.5",
  md: "h-9 text-xs sm:text-sm px-2.5",
  default: "h-10 text-sm px-2.5",
  lg: "h-11 text-sm sm:text-base px-3",
};

export function Combobox({
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder,
  emptyText,
  className,
  triggerClassName,
  popoverClassName,
  hintClassName,
  showSearch,
  searchThreshold = COMBOBOX_SEARCH_THRESHOLD,
  disabled,
  variant = "outline",
  size = "default",
  fullWidth = true,
  dir,
  align = "start",
  sideOffset,
  allowClear = false,
  id,
  creatable = false,
  modal = true,
  renderTrigger,
}: ComboboxProps) {
  const t = useTranslations("Combobox");
  const locale = useLocale();
  const isRtl = locale === "fa" || locale === "ar";

  const [open, setOpen] = React.useState(false);
  const [searchValue, setSearchValue] = React.useState("");

  const selected = options.find(
    (o) => o.value === value || (value && o.label.toLowerCase() === value.toLowerCase())
  );
  const resolvedPlaceholder = placeholder ?? (t ? t("placeholder") : "Select...");
  const resolvedSearchPlaceholder = searchPlaceholder ?? (t ? t("searchPlaceholder") : "Search...");
  const resolvedEmptyText = emptyText ?? (t ? t("emptyText") : "No results.");

  const shouldShowSearch =
    creatable ||
    (typeof showSearch === "boolean"
      ? showSearch
      : options.length > searchThreshold);

  const trimmedSearch = searchValue.trim();
  const isLargeList = options.length > 100;

  const visibleOptions = React.useMemo(() => {
    const matched = trimmedSearch
      ? options.filter((opt) =>
          smartMatchesStrings(
            trimmedSearch,
            [opt.label, opt.value, opt.hint, opt.group, ...(opt.searchTerms ?? [])],
            { enableFuzzy: !isLargeList }
          )
        )
      : options;
    if (!isLargeList) return matched;
    const sliced = matched.slice(0, 100);
    if (!trimmedSearch && selected && !sliced.some((o) => o.value === selected.value)) {
      return [selected, ...sliced.slice(0, 99)];
    }
    return sliced;
  }, [options, isLargeList, trimmedSearch, selected]);

  const showCreateOption =
    creatable &&
    trimmedSearch.length > 0 &&
    !options.some(
      (opt) =>
        opt.value.toLowerCase() === trimmedSearch.toLowerCase() ||
        opt.label.toLowerCase() === trimmedSearch.toLowerCase()
    );

  const resolvedDir = dir ?? (isRtl ? "rtl" : "ltr");
  const [hoveredPreview, setHoveredPreview] = React.useState<{
    text: string;
    hint?: string;
    rect: DOMRect;
  } | null>(null);

  const isUnderline = variant === "underline";

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setHoveredPreview(null);
        if (!next) {
          setSearchValue("");
        }
      }}
      modal={modal}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          id={id}
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          dir={resolvedDir}
          onMouseEnter={(e) => {
            if (open) return;
            const btn = e.currentTarget;
            const displayText = selected
              ? selected.triggerLabel || selected.label
              : value || "";
            const hasEllipsis =
              Boolean(displayText) &&
              Array.from(btn.querySelectorAll("span")).some(
                (sp) => sp.clientWidth > 0 && sp.scrollWidth > sp.clientWidth + 1
              );
            if (hasEllipsis) {
              setHoveredPreview({
                text: displayText,
                hint: selected?.hint,
                rect: btn.getBoundingClientRect(),
              });
            } else {
              setHoveredPreview(null);
            }
          }}
          onMouseLeave={() => setHoveredPreview(null)}
          onBlur={() => setHoveredPreview(null)}
          className={cn(
            // Base styles: match Input geometry, border, background, shadow-none, and focus ring
            fullWidth ? "w-full" : "w-auto",
            "min-w-0 text-start font-medium transition-colors select-none group cursor-pointer outline-none focus-visible:outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 active:scale-100 transform-none rtl:text-right",
            isUnderline
              ? cn(
                  "h-14 bg-transparent border-t-0 border-x-0 border-b-2 border-primary/20 rounded-none px-0 text-base sm:text-lg flex items-center justify-between hover:border-primary/50 focus:border-primary focus-visible:border-primary shadow-none",
                  open && "border-primary"
                )
              : variant === "ghost"
              ? cn("flex items-center justify-between gap-2 rounded-lg bg-transparent hover:bg-muted/40 shadow-none", sizeClasses[size])
              : variant === "unstyled"
              ? "flex items-center justify-between shadow-none"
              : cn(
                  // Default outline: aligned 1:1 with <Input> (border-input, no shadow, identical focus ring)
                  "flex items-center justify-between gap-2 border border-input bg-white dark:bg-black text-foreground rounded-lg shadow-none focus-visible:border-blue-500 focus-visible:ring-1 focus-visible:ring-blue-500/35 disabled:bg-muted/50 dark:disabled:bg-muted/30",
                  open && "border-blue-500 ring-1 ring-blue-500/35",
                  sizeClasses[size]
                ),
            !selected && !value && (isUnderline ? "text-muted-foreground/60" : "text-muted-foreground"),
            className,
            triggerClassName
          )}
        >
          {renderTrigger ? (
            renderTrigger(selected, open)
          ) : (
            <>
              <div className="flex items-center gap-2 truncate min-w-0 flex-1 rtl:text-right">
                {selected?.icon && <span className="shrink-0 flex items-center justify-center">{selected.icon}</span>}
                <span className={cn("truncate", !selected && !value && (isUnderline ? "text-muted-foreground/60" : "text-muted-foreground"))}>
                  {selected ? (selected.triggerLabel || selected.label) : (value || resolvedPlaceholder)}
                </span>
              </div>
              {isUnderline ? (
                <ChevronDown
                  className={cn(
                    "size-5 shrink-0 text-muted-foreground/60 transition-all duration-200 group-hover:text-primary",
                    open && "rotate-180 text-primary"
                  )}
                />
              ) : (
                <span className="ms-1.5 flex size-5 items-center justify-center rounded text-muted-foreground/60 transition-colors group-hover:text-foreground hover:bg-accent/80 hover:text-foreground shrink-0">
                  <ChevronDown
                    className={cn(
                      "size-3.5 shrink-0 transition-transform duration-200",
                      open && "rotate-180 text-primary"
                    )}
                  />
                </span>
              )}
            </>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        className={cn(
          "w-max p-0 z-[200] rounded-xl border border-border/60 bg-popover text-popover-foreground shadow-lg data-open:zoom-in-100 data-closed:zoom-out-100 overflow-hidden overscroll-contain",
          popoverClassName
        )}
        style={{
          minWidth: "max(var(--radix-popover-trigger-width), 220px)",
          maxWidth:
            "min(calc(100vw - 24px), var(--radix-popover-content-available-width, calc(100vw - 24px)), 540px)",
        }}
        align={align}
        sideOffset={sideOffset ?? 4}
        dir={resolvedDir}
        onWheel={(e) => e.stopPropagation()}
      >
        <Command shouldFilter={false} className="p-0">
          {shouldShowSearch && (
            <CommandInput
              value={searchValue}
              onValueChange={setSearchValue}
              placeholder={resolvedSearchPlaceholder}
              className="rtl:text-right"
            />
          )}
          <CommandList
            onMouseLeave={() => setHoveredPreview(null)}
            onScroll={() => setHoveredPreview(null)}
            className={cn(
              "relative z-10 p-1",
              shouldShowSearch && "pt-3"
            )}
          >
            <CommandEmpty>{resolvedEmptyText}</CommandEmpty>
            {showCreateOption && (
              <CommandGroup>
                <CommandItem
                  value={trimmedSearch}
                  keywords={[trimmedSearch]}
                  onSelect={() => {
                    onChange?.(trimmedSearch);
                    setSearchValue("");
                    setOpen(false);
                  }}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget;
                    const text = t("create", { value: trimmedSearch });
                    const hasEllipsis = Array.from(el.querySelectorAll("span")).some(
                      (sp) => sp.clientWidth > 0 && sp.scrollWidth > sp.clientWidth + 1
                    );
                    if (hasEllipsis) {
                      setHoveredPreview({
                        text,
                        rect: el.getBoundingClientRect(),
                      });
                    } else {
                      setHoveredPreview(null);
                    }
                  }}
                  onMouseLeave={() => setHoveredPreview(null)}
                  className="group rtl:text-right w-full flex items-center gap-2 px-2.5 py-1.5 cursor-pointer text-primary font-medium border-b border-border/30 mb-1"
                >
                  <Plus className="size-3.5 shrink-0" />
                  <span className="truncate whitespace-nowrap">{t("create", { value: trimmedSearch })}</span>
                </CommandItem>
              </CommandGroup>
            )}
            {(() => {
              const renderItem = (opt: ComboboxOption, idx: number, keyPrefix: string) => {
                const isActive = value === opt.value;
                return (
                  <CommandItem
                    key={`${keyPrefix}-${opt.value}-${idx}`}
                    value={opt.label || opt.value}
                    keywords={opt.searchTerms || [opt.label, opt.value, opt.group || ""].filter(Boolean)}
                    onSelect={() => {
                      if (opt.disabled) return;
                      if (allowClear && isActive) {
                        onChange?.("");
                      } else {
                        onChange?.(opt.value);
                      }
                      setOpen(false);
                    }}
                    disabled={opt.disabled}
                    onMouseEnter={(e) => {
                      const el = e.currentTarget;
                      const isTruncated = Array.from(el.querySelectorAll("span")).some(
                        (sp) => sp.clientWidth > 0 && sp.scrollWidth > sp.clientWidth + 1
                      );
                      if (isTruncated) {
                        setHoveredPreview({
                          text: opt.label,
                          hint: opt.hint,
                          rect: el.getBoundingClientRect(),
                        });
                      } else {
                        setHoveredPreview(null);
                      }
                    }}
                    onMouseLeave={() => setHoveredPreview(null)}
                    className={cn(
                      "rtl:text-right w-full flex items-center justify-between gap-2 px-2.5 py-1.5 cursor-pointer transition-none",
                      isActive &&
                        "bg-blue-600/12 text-blue-700 font-semibold ring-1 ring-inset ring-blue-600/25 dark:bg-blue-400/18 dark:text-blue-200 dark:ring-blue-400/30 data-selected:bg-blue-600! data-selected:text-white! data-selected:ring-0! dark:data-selected:bg-blue-500!",
                      opt.disabled && "opacity-40 cursor-not-allowed pointer-events-none"
                    )}
                  >
                    <div className="flex-1 flex flex-nowrap items-center justify-between gap-x-2.5 rtl:text-right min-w-0">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {opt.icon && (
                          <span className="shrink-0 flex items-center justify-center">{opt.icon}</span>
                        )}
                        <span className="truncate whitespace-nowrap">{opt.label}</span>
                      </div>
                      {opt.hint && (
                        <span
                          className={cn(
                            "shrink-0 max-w-[45%] truncate whitespace-nowrap select-none rounded-md px-1.5 py-0.5 text-[11px] font-medium leading-4 tracking-tight transition-none",
                            isActive
                              ? "bg-blue-600/15 text-blue-700 ring-1 ring-inset ring-blue-600/20 dark:bg-blue-400/20 dark:text-blue-200 dark:ring-blue-400/25"
                              : "bg-black/[0.06] text-foreground/70 ring-1 ring-inset ring-black/[0.06] dark:bg-white/[0.08] dark:text-foreground/75 dark:ring-white/[0.08]",
                            isRtl && "fa-num",
                            hintClassName,
                            opt.hintClassName,
                            "group-data-selected/command-item:bg-white/20! group-data-selected/command-item:text-white! group-data-selected/command-item:ring-white/25! group-data-selected/command-item:opacity-100!"
                          )}
                        >
                          {opt.hint}
                        </span>
                      )}
                    </div>
                  </CommandItem>
                );
              };

              const hasGroups = visibleOptions.some((o) => Boolean(o.group?.trim()));
              if (!hasGroups) {
                return (
                  <CommandGroup>
                    {visibleOptions.map((opt, idx) => renderItem(opt, idx, "flat"))}
                  </CommandGroup>
                );
              }

              const fallbackGroup = isRtl ? "سایر" : "Other";
              const grouped = new Map<string, ComboboxOption[]>();
              for (const opt of visibleOptions) {
                const g = opt.group?.trim() || fallbackGroup;
                const bucket = grouped.get(g);
                if (bucket) {
                  bucket.push(opt);
                } else {
                  grouped.set(g, [opt]);
                }
              }

              return Array.from(grouped.entries()).map(([groupLabel, items], gIdx) => (
                <CommandGroup
                  key={`grp-${groupLabel}-${gIdx}`}
                  heading={
                    <div className="flex items-center justify-between gap-2 px-1 py-0.5 text-[11px] font-bold text-primary/90">
                      <span className="truncate">{groupLabel}</span>
                      <span
                        className={cn(
                          "shrink-0 rounded-full bg-primary/10 px-1.5 py-0 text-[10px] font-semibold text-primary tabular-nums",
                          isRtl && "fa-num"
                        )}
                      >
                        {items.length}
                      </span>
                    </div>
                  }
                  className={cn(
                    gIdx > 0 && "mt-1 border-t border-border/40 pt-1.5"
                  )}
                >
                  {items.map((opt, idx) => renderItem(opt, idx, `g${gIdx}`))}
                </CommandGroup>
              ));
            })()}
          </CommandList>
        </Command>
      </PopoverContent>
      {hoveredPreview &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            dir={resolvedDir}
            className="fixed z-[9999] pointer-events-none max-w-sm rounded-lg border border-border/80 bg-zinc-900 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-950 px-2.5 py-1.5 text-[11.5px] leading-relaxed shadow-xl whitespace-normal break-words"
            style={{
              top: Math.max(8, hoveredPreview.rect.top - 8),
              left: Math.min(
                Math.max(8, hoveredPreview.rect.left),
                window.innerWidth - 360
              ),
              transform: "translateY(-100%)",
            }}
          >
            <div className="font-semibold">{hoveredPreview.text}</div>
            {hoveredPreview.hint && (
              <div className="text-[10.5px] opacity-80 mt-0.5">{hoveredPreview.hint}</div>
            )}
          </div>,
          document.body
        )}
    </Popover>
  );
}
