"use client";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type SetStateAction,
} from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { primaryActionClass } from "@/components/ui/button";
import {
  cleanObsoleteDrafts,
  readSession,
  sessionRevision,
  startFreshSession,
  subscribeSession,
  writeSession,
} from "./session";
export function ActivePlanningSession({
  children,
}: {
  children: React.ReactNode;
}) {
  const revision = useSyncExternalStore(
    subscribeSession,
    sessionRevision,
    () => 0,
  );
  useEffect(() => {
    cleanObsoleteDrafts();
  }, []);
  return (
    <div key={revision} className="contents">
      {children}
    </div>
  );
}
export function StartPlanningAction() {
  return (
    <Link
      href="/equipment"
      className={primaryActionClass}
      onClick={() => startFreshSession()}
    >
      Start planning
      <ArrowRight size={18} aria-hidden />
    </Link>
  );
}
/** Retain controlled inputs across client navigation, without persisting on reload. */
export function useSessionState<T>(
  key: string,
  initial: T | (() => T),
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(initial);
  const initialRef = useRef(initial);
  useEffect(() => {
    const timer = setTimeout(() => {
      const stored = readSession<T>(key);
      if (stored !== undefined) setValue(stored);
      else
        setValue(
          typeof initialRef.current === "function"
            ? (initialRef.current as () => T)()
            : initialRef.current,
        );
    }, 0);
    return () => clearTimeout(timer);
  }, [key]);
  function set(next: SetStateAction<T>) {
    setValue((previous) => {
      const result =
        typeof next === "function" ? (next as (old: T) => T)(previous) : next;
      writeSession(key, result);
      return result;
    });
  }
  return [value, set];
}
