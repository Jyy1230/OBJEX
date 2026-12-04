"use client";
import { useSessionState } from "../spatial/active-session";
import { sessionRevision, subscribeSession } from "../spatial/session";
import { validateAIOutput } from "./validation";
import { useEffect, useRef, useState } from "react";
import {
  normaliseSpecifications,
  stable,
  type AIAction,
  type AIInput,
  type AIResults,
} from "./contracts";
import { readAI, saveAI, AI_EVENT, emptyAI, type AIState } from "./local";
const results = new Map<
  string,
  { data: unknown; model: string; time: number }
>();
const pending = new Map<string, Promise<{ data: unknown; model: string }>>();
let session: string | undefined;
subscribeSession(() => {
  results.clear();
  pending.clear();
  session = undefined;
});
export function useAI<K extends AIAction>(action: K, scope = "global") {
  const [data, setData] = useSessionState<AIResults[K] | null>(
      `ai:${action}:${scope}:data`,
      null,
    ),
    [model, setModel] = useSessionState(`ai:${action}:${scope}:model`, ""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const lock = useRef(false);
  const revision = useRef(0);
  const requestKey = useRef("");
  async function run(input: Omit<AIInput, "session" | "consent">) {
    if (lock.current) return;
    lock.current = true;
    const r = ++revision.current;
    const epoch = sessionRevision();
    setBusy(true);
    setError("");
    setData(null);
    try {
      session ??= crypto.randomUUID();
      const payload = { ...input, session, consent: true as const };
      const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(action + stable(payload)),
      );
      const key = Array.from(new Uint8Array(digest))
        .map((x) => x.toString(16).padStart(2, "0"))
        .join("");
      requestKey.current = key;
      const cached = results.get(key);
      let answer =
        cached && Date.now() - cached.time < 600000 ? cached : undefined;
      if (!answer) {
        let task = pending.get(key);
        if (!task) {
          task = (async () => {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 30000);
            try {
              const response = await fetch(`/api/ai/${action}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
                signal: controller.signal,
              });
              const body = await response.json();
              if (!response.ok)
                throw new Error(
                  typeof body.error === "string"
                    ? body.error +
                        ([
                          "schema",
                          "output",
                          "key",
                          "model",
                          "limit",
                          "credits",
                          "timeout",
                          "service",
                        ].includes(body.code)
                          ? ` (Code: ${body.code})`
                          : "")
                    : "AI temporarily unavailable. Continue manually.",
                );
              if (body.source !== "live-ai" || typeof body.model !== "string")
                throw new Error(
                  "AI response could not be validated. Continue manually.",
                );
              const parsed = validateAIOutput(action, body.data);
              const data =
                action === "extract-specifications"
                  ? normaliseSpecifications(
                      parsed as AIResults["extract-specifications"],
                      input.image ? undefined : input.text,
                    )
                  : parsed;
              return { data, model: body.model };
            } finally {
              clearTimeout(timer);
            }
          })();
          pending.set(key, task);
        }
        try {
          const fresh = await task;
          answer = { ...fresh, time: Date.now() };
          if (results.size >= 12) results.delete(results.keys().next().value!);
          if (epoch === sessionRevision()) results.set(key, answer);
        } finally {
          pending.delete(key);
        }
      }
      if (r === revision.current && epoch === sessionRevision()) {
        setData(answer.data as AIResults[K]);
        setModel(answer.model);
      }
    } catch (e) {
      if (r === revision.current && epoch === sessionRevision())
        setError(
          e instanceof Error && e.name !== "AbortError"
            ? e.message
            : "AI took too long. No automatic retry was made. Continue manually.",
        );
    } finally {
      lock.current = false;
      if (r === revision.current && epoch === sessionRevision()) setBusy(false);
    }
  }
  function clear() {
    revision.current++;
    setData(null);
    setModel("");
    setError("");
    setBusy(false);
  }
  return { data, model, busy, error, run, clear, requestKey };
}
export function useAIState() {
  const [state, setState] = useState<AIState>(emptyAI),
    [warning, setWarning] = useState("");
  useEffect(() => {
    const restore = () => setState(readAI());
    const t = setTimeout(restore, 0);
    window.addEventListener(AI_EVENT, restore);
    window.addEventListener("storage", restore);
    return () => {
      clearTimeout(t);
      window.removeEventListener(AI_EVENT, restore);
      window.removeEventListener("storage", restore);
    };
  }, []);
  function save(next: AIState) {
    try {
      saveAI(next);
      setState(next);
      setWarning("");
      return true;
    } catch (e) {
      setWarning(e instanceof Error ? e.message : "Could not save AI notes.");
      return false;
    }
  }
  return { state, save, warning };
}
