"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ALargeSmall } from "lucide-react";

/**
 * In-app text size setting for older adults and people with low vision.
 * Grounded in NN/g's senior-user research, the JMIR 2023 review of mobile
 * guidelines for older adults ("accessibility settings") and WCAG 1.4.4.
 * Presentation only: it stores a display preference, never plan data.
 */
export const TEXT_SIZE_KEY = "ruang:text-size:v1";
const sizes = [
  { id: "standard", label: "A", title: "Standard" },
  { id: "large", label: "A+", title: "Large" },
  { id: "xlarge", label: "A++", title: "Extra large" },
] as const;
type Size = (typeof sizes)[number]["id"];

/** Runs before first paint (from the root layout) so the page never jumps. */
export const textSizeBootstrap = `try{var s=localStorage.getItem("${TEXT_SIZE_KEY}");if(s==="large"||s==="xlarge")document.documentElement.dataset.textSize=s}catch(e){}`;

const EVENT = "ruang:text-size";
const read = (): Size => {
  const v = document.documentElement.dataset.textSize;
  return v === "large" || v === "xlarge" ? v : "standard";
};
const subscribe = (notify: () => void) => {
  window.addEventListener(EVENT, notify);
  return () => window.removeEventListener(EVENT, notify);
};

/** Applies and remembers a display preference (outside React so render stays pure). */
function applyTextSize(next: Size) {
  if (next === "standard") delete document.documentElement.dataset.textSize;
  else document.documentElement.dataset.textSize = next;
  try {
    if (next === "standard") localStorage.removeItem(TEXT_SIZE_KEY);
    else localStorage.setItem(TEXT_SIZE_KEY, next);
  } catch {
    // Storage can be unavailable (private mode); the setting still applies for this visit.
  }
  window.dispatchEvent(new Event(EVENT));
}

/** A single "Aa" icon in the top-right corner that opens a small text size menu. */
export function TextSizeControl() {
  const size = useSyncExternalStore(subscribe, read, () => "standard");
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const current = sizes.find((s) => s.id === size)!;
  return (
    <div className="text-size-control" ref={root}>
      <button
        ref={trigger}
        type="button"
        className={`text-size-trigger ${size !== "standard" ? "is-active" : ""}`}
        aria-expanded={open}
        aria-controls="text-size-menu"
        aria-label={`Text size: ${current.title}`}
        title="Text size"
        onClick={() => setOpen(!open)}
      >
        <ALargeSmall size={24} strokeWidth={1.9} aria-hidden />
      </button>
      {open && (
        <fieldset id="text-size-menu" className="text-size-menu">
          <legend>Text size</legend>
          {sizes.map((s) => (
            <label key={s.id} className="text-size-option">
              <input
                type="radio"
                name="text-size"
                checked={size === s.id}
                onChange={() => applyTextSize(s.id)}
              />
              <span
                className={`text-size-sample text-size-${s.id}`}
                aria-hidden="true"
              >
                {s.label}
              </span>
              <span>{s.title}</span>
            </label>
          ))}
          <p className="text-size-hint">
            Makes text and buttons bigger on every page.
          </p>
        </fieldset>
      )}
    </div>
  );
}
