"use client";
import { useState } from "react";
import { Sparkles, ChevronDown } from "lucide-react";
import { prepareAIImage } from "./image";
export function AIPanel({
  title,
  children,
  entry = false,
  subtitle,
  icon,
  className = "",
}: {
  title: string;
  className?: string;
  children: React.ReactNode;
  entry?: boolean;
  subtitle?: string;
  icon?: React.ReactNode;
}) {
  return (
    <details
      className={`panel ai-panel my-5 ${className} ${entry ? "ai-discovery-entry" : ""}`}
    >
      <summary className="flex min-h-12 cursor-pointer items-center gap-2 text-small font-semibold">
        {icon ?? <Sparkles aria-hidden size={18} />}
        <span className="min-w-0 flex-1">
          <span>{title}</span>
          {subtitle && (
            <span className="mt-1 block text-caption font-normal text-muted">
              {subtitle}
            </span>
          )}
        </span>
        <ChevronDown size={18} className="ai-chevron" aria-hidden="true" />
      </summary>
      <div className="ai-panel-content space-y-4">{children}</div>
    </details>
  );
}
export function Privacy({
  checked,
  onChange,
  concise = false,
}: {
  concise?: boolean;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <>
    <label className="privacy-consent flex min-h-11 items-start gap-3 text-small">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {concise ? (
        "Share these planning inputs with external AI via Vercel AI Gateway. Avoid personal or medical information. Photos are not saved by RUANG."
      ) : (
        <>
          {" "}
          I agree to send these inputs to an external AI service via Vercel AI
          Gateway. Avoid people, names, private documents and medical records.
          Photos are not saved by RUANG. Manual planning remains available.
        </>
      )}
    </label>
    {!checked && (
      // Explain why the AI button below is unavailable instead of leaving a silent disabled state.
      <p className="consent-hint">
        Tick the box above to use AI. You can always continue without it.
      </p>
    )}
    </>
  );
}
export function AIState({
  busy,
  error,
  available,
}: {
  busy: boolean;
  error: string;
  available?: boolean;
}) {
  return (
    <>
      {busy && (
        <p role="status" className="ai-loading text-small">
          Processing your request…
        </p>
      )}
      {error && (
        <p role="alert" className="safety-note">
          {error}
        </p>
      )}
      {available && (
        <p className="text-caption text-accent">
          AI-assisted · Review required
        </p>
      )}
      <p className="text-caption text-muted">
        Suggestions are not clinical advice, verified measurements or a
        safety/accessibility assessment.
      </p>
    </>
  );
}
export function Lines({ title, items }: { title: string; items: string[] }) {
  return items.length ? (
    <section>
      <h3 className="text-small font-semibold">{title}</h3>
      <ul className="mt-2 space-y-2 text-small text-muted">
        {items.map((x, i) => (
          <li className="break-words" key={i}>
            • {x}
          </li>
        ))}
      </ul>
    </section>
  ) : null;
}
export function ImageInput({
  label,
  onChange,
  value,
  camera = false,
}: {
  label: string;
  onChange: (s: string) => void;
  value?: string;
  camera?: boolean;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function choose(file?: File) {
    if (!file) return;
    setBusy(true);
    onChange("");
    setError("");
    try {
      onChange(await prepareAIImage(file));
    } catch (e) {
      onChange("");
      setError(e instanceof Error ? e.message : "Image could not be read.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-2">
      <label className="block text-small">
        {label}
        <input
          className="field max-w-full"
          aria-label={label}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={(e) => void choose(e.target.files?.[0])}
        />
      </label>
      {camera && (
        <label className="secondary cursor-pointer">
          Take room photo
          <input
            aria-label="Take room photo"
            className="sr-only"
            type="file"
            accept="image/*"
            capture="environment"
            disabled={busy}
            onChange={(e) => void choose(e.target.files?.[0])}
          />
        </label>
      )}
      {busy && <p role="status">Preparing image…</p>}
      {error && (
        <p role="alert" className="text-small text-error">
          {error}
        </p>
      )}
      {value && (
        <>
          <div
            role="img"
            aria-label="Selected AI image preview"
            className="h-40 rounded-control bg-contain bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${value})` }}
          />
          <button
            type="button"
            className="secondary"
            onClick={() => onChange("")}
          >
            Remove image
          </button>
        </>
      )}
    </div>
  );
}
