"use client";

import { useRef } from "react";

/**
 * A row of single-character boxes (used for the 6-digit sign-in code and the
 * 5-character member access code). Supports typing, backspace, arrows and paste.
 */
export function CodeInput({
  length,
  value,
  onChange,
  onComplete,
  numeric = false,
  autoFocus = false,
  disabled = false,
  label,
  size = "md",
}: {
  length: number;
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  numeric?: boolean;
  autoFocus?: boolean;
  disabled?: boolean;
  label: string;
  size?: "md" | "lg";
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const clean = (s: string) =>
    numeric ? s.replace(/\D/g, "") : s.toUpperCase().replace(/[^A-Z0-9]/g, "");

  const setAt = (index: number, chars: string) => {
    const start = Math.min(index, value.length);
    const next = (value.slice(0, start) + chars + value.slice(start + chars.length)).slice(0, length);
    onChange(next);
    refs.current[Math.min(start + chars.length, length - 1)]?.focus();
    if (next.length === length) onComplete?.(next);
  };

  const box =
    size === "lg"
      ? "h-14 w-12 text-2xl sm:h-14 sm:w-12"
      : "h-12 w-10 text-xl sm:h-14 sm:w-12";

  return (
    <div className="flex justify-center gap-2 sm:gap-3" role="group" aria-label={label}>
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          aria-label={`${label} character ${i + 1}`}
          value={value[i] ?? ""}
          disabled={disabled}
          autoFocus={autoFocus && i === 0}
          inputMode={numeric ? "numeric" : "text"}
          autoComplete={i === 0 && numeric ? "one-time-code" : "off"}
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          maxLength={length}
          className={`${box} rounded-xl border-2 text-center font-mono font-bold text-ink shadow-[0_2px_0_var(--color-line)] outline-none transition focus:-translate-y-0.5 focus:border-forest-700 focus:ring-4 focus:ring-mint-100 disabled:opacity-60 ${value[i] ? "border-forest-700/40 bg-mint-50" : "border-line bg-white"}`}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            const chars = clean(e.target.value);
            if (!chars) {
              const arr = value.split("");
              arr.splice(i, 1);
              onChange(arr.join(""));
              return;
            }
            // Several characters at once = autofill/paste. Two = typed over an existing one.
            if (chars.length > 2 || (chars.length === 2 && !value[i])) setAt(i, chars);
            else setAt(i, chars[chars.length - 1]);
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !value[i] && i > 0) {
              e.preventDefault();
              onChange(value.slice(0, i - 1));
              refs.current[i - 1]?.focus();
            } else if (e.key === "ArrowLeft" && i > 0) {
              refs.current[i - 1]?.focus();
            } else if (e.key === "ArrowRight" && i < length - 1) {
              refs.current[i + 1]?.focus();
            }
          }}
          onPaste={(e) => {
            e.preventDefault();
            const chars = clean(e.clipboardData.getData("text"));
            if (chars) setAt(0, chars);
          }}
        />
      ))}
    </div>
  );
}
