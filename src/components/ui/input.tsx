import * as React from "react";
import { CaretUp as ChevronUp, CaretDown as ChevronDown } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import {
  type InputFormat,
  getFormatMeta,
  inferFormatFromInputType,
  sanitizeInputValue,
  validateInputValue,
} from "@/lib/input-formats";

export interface InputProps extends React.ComponentProps<"input"> {
  /**
   * Field Format Guard (Rule 58): enforces character filtering, inputMode,
   * direction, maxLength, and blur validation for the field's semantic content.
   */
  format?: InputFormat;
  /** Block invalid characters while typing/pasting. Defaults to true. */
  strictFormat?: boolean;
  /** Show inline validation error below the input on blur. Defaults to true when `format` is explicit. */
  showFormatError?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type,
      step,
      disabled,
      readOnly,
      onWheel,
      onChange,
      onBlur,
      onPaste,
      dir,
      inputMode,
      maxLength,
      autoComplete,
      format,
      strictFormat = true,
      showFormatError,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref
  ) => {
    const innerRef = React.useRef<HTMLInputElement>(null);
    const timeoutRef = React.useRef<NodeJS.Timeout | null>(null);
    const intervalRef = React.useRef<NodeJS.Timeout | null>(null);
    const [formatError, setFormatError] = React.useState<string | null>(null);

    React.useImperativeHandle(ref, () => innerRef.current!);

    const activeFormat = type === "number" ? undefined : (format ?? inferFormatFromInputType(type));
    const formatMeta = activeFormat ? getFormatMeta(activeFormat) : undefined;
    const shouldShowError = showFormatError ?? Boolean(activeFormat && activeFormat !== "persian_text" && activeFormat !== "english_text");
    const effectiveInputMode = inputMode ?? formatMeta?.inputMode;
    const effectiveMaxLength = maxLength ?? formatMeta?.maxLength;
    const effectiveAutoComplete = autoComplete ?? formatMeta?.autoComplete;

    const getErrorMessage = React.useCallback((res: { messageFa?: string; messageEn?: string }) => {
      if (typeof document !== "undefined") {
        const lang = document.documentElement.lang?.toLowerCase() || "";
        const docDir = document.documentElement.dir?.toLowerCase() || "";
        const isFa = lang.startsWith("fa") || docDir === "rtl";
        return (isFa ? res.messageFa : res.messageEn) || res.messageEn || res.messageFa || null;
      }
      return res.messageEn || res.messageFa || null;
    }, []);

    const handleChange = React.useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        if (activeFormat && strictFormat) {
          const original = e.target.value;
          const sanitized = sanitizeInputValue(original, activeFormat);
          if (sanitized !== original) {
            e.target.value = sanitized;
            const el = innerRef.current;
            if (el) el.value = sanitized;
          }
          if (formatError) {
            const res = validateInputValue(e.target.value, activeFormat);
            if (res.valid) setFormatError(null);
          }
        }
        onChange?.(e);
      },
      [activeFormat, strictFormat, formatError, onChange]
    );

    const handleBlur = React.useCallback(
      (e: React.FocusEvent<HTMLInputElement>) => {
        if (activeFormat && shouldShowError) {
          const val = e.target.value;
          const res = validateInputValue(val, activeFormat);
          setFormatError(res.valid ? null : getErrorMessage(res));
        }
        onBlur?.(e);
      },
      [activeFormat, shouldShowError, getErrorMessage, onBlur]
    );

    const handlePaste = React.useCallback(
      (e: React.ClipboardEvent<HTMLInputElement>) => {
        if (activeFormat && strictFormat && !readOnly && !disabled) {
          const pasted = e.clipboardData?.getData("text") ?? "";
          if (pasted) {
            const target = e.currentTarget;
            const start = target.selectionStart ?? target.value.length;
            const end = target.selectionEnd ?? target.value.length;
            const merged = target.value.slice(0, start) + pasted + target.value.slice(end);
            const sanitized = sanitizeInputValue(merged, activeFormat);
            if (sanitized !== merged) {
              e.preventDefault();
              const nativeSetter = Object.getOwnPropertyDescriptor(
                window.HTMLInputElement.prototype,
                "value"
              )?.set;
              if (nativeSetter) {
                nativeSetter.call(target, sanitized);
              } else {
                target.value = sanitized;
              }
              target.dispatchEvent(new Event("input", { bubbles: true }));
            }
          }
        }
        onPaste?.(e);
      },
      [activeFormat, strictFormat, readOnly, disabled, onPaste]
    );

    const resolvedStep = type === "number" && step === undefined ? "any" : step;

    const clearHold = React.useCallback(() => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }, []);

    React.useEffect(() => {
      return () => clearHold();
    }, [clearHold]);

    const handleStep = React.useCallback(
      (direction: 1 | -1) => {
        const el = innerRef.current;
        if (!el || disabled || readOnly) return;

        const min = el.min !== "" ? parseFloat(el.min) : -Infinity;
        const max = el.max !== "" ? parseFloat(el.max) : Infinity;
        const parsedStep =
          step && step !== "any" ? parseFloat(String(step)) : 1;
        const effectiveStep = isNaN(parsedStep) || parsedStep <= 0 ? 1 : parsedStep;

        let current = parseFloat(el.value);
        if (isNaN(current)) {
          current =
            direction > 0
              ? min !== -Infinity && min > 0
                ? min
                : 0
              : min !== -Infinity
              ? min
              : 0;
        }

        let next = current + direction * effectiveStep;

        const stepDecimals =
          effectiveStep.toString().split(".")[1]?.length || 0;
        const currentDecimals =
          el.value.toString().split(".")[1]?.length || 0;
        const precision = Math.max(stepDecimals, currentDecimals);
        next = parseFloat(next.toFixed(Math.min(precision, 10)));

        if (next < min) next = min;
        if (next > max) next = max;

        const nativeSetter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          "value"
        )?.set;
        if (nativeSetter) {
          nativeSetter.call(el, String(next));
        } else {
          el.value = String(next);
        }

        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      },
      [disabled, readOnly, step]
    );

    const startHold = React.useCallback(
      (direction: 1 | -1) => {
        handleStep(direction);
        clearHold();
        timeoutRef.current = setTimeout(() => {
          intervalRef.current = setInterval(() => {
            handleStep(direction);
          }, 60);
        }, 350);
      },
      [handleStep, clearHold]
    );

    const isNumber = type === "number";
    const isNumericInput =
      isNumber ||
      type === "tel" ||
      effectiveInputMode === "numeric" ||
      effectiveInputMode === "decimal" ||
      effectiveInputMode === "tel";
    const isLtrInput =
      isNumericInput ||
      type === "email" ||
      type === "password" ||
      type === "url" ||
      effectiveInputMode === "email" ||
      effectiveInputMode === "url" ||
      formatMeta?.dir === "ltr";
    const hasExplicitWidth =
      typeof className === "string" &&
      /\bw-(?!full\b)(?:\[[^\]]+\]|\d+|fit|auto|min|max|screen|px|\d+\/\d+)\b/.test(className);
    const resolvedDir = dir ?? (isLtrInput ? "ltr" : formatMeta?.dir);
    const isAriaInvalid = ariaInvalid ?? (formatError ? true : undefined);

    const inputElement = (
      <input
        ref={innerRef}
        type={type}
        step={resolvedStep}
        disabled={disabled}
        readOnly={readOnly}
        data-slot="input"
        data-format={activeFormat}
        {...props}
        inputMode={effectiveInputMode}
        maxLength={effectiveMaxLength}
        autoComplete={effectiveAutoComplete}
        aria-invalid={isAriaInvalid}
        dir={resolvedDir}
        onChange={handleChange}
        onBlur={handleBlur}
        onPaste={handlePaste}
        className={cn(
          "border-input file:text-foreground placeholder:text-muted-foreground focus-visible:border-blue-500 focus-visible:ring-1 focus-visible:ring-blue-500/35 disabled:bg-muted/50 aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive/20 dark:bg-black dark:disabled:bg-muted/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 h-10 w-full min-w-0 rounded-lg border bg-white text-foreground px-2.5 py-1 text-sm font-medium transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
          isLtrInput && "ltr text-left",
          isNumericInput && "tabular-nums",
          isNumber &&
            "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none pr-7 min-w-[4.5rem]",
          className
        )}
        onWheel={(e) => {
          if (isNumber) {
            (e.target as HTMLElement).blur();
          }
          onWheel?.(e);
        }}
      />
    );

    if (!isNumber) {
      if (formatError) {
        return (
          <div className={cn("min-w-0", hasExplicitWidth ? "inline-flex flex-col w-fit" : "w-full")}>
            {inputElement}
            <p className="mt-1 text-[11px] font-medium text-destructive leading-snug" role="alert">
              {formatError}
            </p>
          </div>
        );
      }
      return inputElement;
    }

    return (
      <div
        dir="ltr"
        className={cn(
          "relative items-center min-w-[4.5rem]",
          hasExplicitWidth ? "inline-flex w-fit" : "flex w-full"
        )}
      >
        {inputElement}
        <div className="absolute right-1 inset-y-0 flex flex-col justify-center items-center w-4 select-none pointer-events-auto py-1">
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled || readOnly}
            onMouseDown={(e) => {
              e.preventDefault();
              startHold(1);
            }}
            onMouseUp={clearHold}
            onMouseLeave={clearHold}
            onTouchStart={(e) => {
              e.preventDefault();
              startHold(1);
            }}
            onTouchEnd={clearHold}
            className="flex h-[42%] w-full items-center justify-center rounded text-muted-foreground/60 hover:text-foreground hover:bg-accent/80 active:bg-accent active:text-primary transition-all duration-150 disabled:opacity-20 disabled:pointer-events-none cursor-pointer"
            aria-label="Increase value"
          >
            <ChevronUp className="size-3 stroke-[2.5]" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled || readOnly}
            onMouseDown={(e) => {
              e.preventDefault();
              startHold(-1);
            }}
            onMouseUp={clearHold}
            onMouseLeave={clearHold}
            onTouchStart={(e) => {
              e.preventDefault();
              startHold(-1);
            }}
            onTouchEnd={clearHold}
            className="flex h-[42%] w-full items-center justify-center rounded text-muted-foreground/60 hover:text-foreground hover:bg-accent/80 active:bg-accent active:text-primary transition-all duration-150 disabled:opacity-20 disabled:pointer-events-none cursor-pointer"
            aria-label="Decrease value"
          >
            <ChevronDown className="size-3 stroke-[2.5]" />
          </button>
        </div>
      </div>
    );
  }
);

Input.displayName = "Input";

export { Input };

