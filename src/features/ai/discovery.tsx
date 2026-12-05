"use client";
import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";
import { useSessionState } from "../spatial/active-session";
import { useAI } from "./use-ai";
import { AIPanel } from "./shared";
import { finderResults } from "./finder-results";
import { Button } from "@/components/ui/button";

const examples = [
  {
    label: "Preparing for hospital discharge",
    text: "My elderly mother is coming home from hospital soon. She has difficulty getting out of bed and moving around independently. I want to prepare a comfortable space, but I'm not sure what equipment to look for.",
  },
  {
    label: "Helping a loved one move around",
    text: "My father has difficulty walking around the house independently. I want to explore equipment options to help with moving between rooms.",
  },
  {
    label: "Making the bathroom easier to use",
    text: "My mother finds standing for long periods and getting to the toilet difficult. I want to explore options for using the bathroom at home.",
  },
];
export function Discovery() {
  const ai = useAI("discover-equipment");
  const [need, setNeed] = useSessionState("discovery:need", "");
  const [consent, setConsent] = useSessionState("discovery:consent", false);
  const input = useRef<HTMLTextAreaElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (ai.data) heading.current?.focus();
  }, [ai.data]);
  const result = ai.data ? finderResults(ai.data) : null;
  return (
    <AIPanel
      entry
      title="What equipment do I need?"
      className="equipment-discovery"
    >
      {!result ? (
        <>
          <p>
            Describe your situation and discover equipment options to explore.
          </p>
          <form
            className="discovery-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!consent || !need.trim() || ai.busy) return;
              void ai.run({ text: need.trim(), discoveryMode: "situation" });
            }}
          >
            <label>
              Tell us about your situation
              <textarea
                ref={input}
                className="field"
                required
                maxLength={1200}
                value={need}
                placeholder="e.g. My mother is coming home from hospital and needs help moving around."
                onChange={(e) => {
                  setNeed(e.target.value);
                  ai.clear();
                }}
              />
            </label>
            <div
              className="discovery-examples"
              aria-label="Quick-start examples"
            >
              {examples.map((example) => (
                <button
                  className="chip discovery-example"
                  type="button"
                  key={example.label}
                  aria-pressed={need === example.text}
                  disabled={ai.busy}
                  onClick={() => {
                    setNeed(example.text);
                    ai.clear();
                    input.current?.focus();
                  }}
                >
                  {example.label}
                </button>
              ))}
            </div>
            <div className="discovery-consent">
              <label>
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    if (!e.target.checked) ai.clear();
                  }}
                />
                <span>
                  I agree to share these inputs with external AI via Vercel AI
                  Gateway.
                </span>
              </label>
              <p>Avoid sharing personal or medical information.</p>
            </div>
            <Button
              className="discovery-submit"
              disabled={!consent || !need.trim() || ai.busy}
              type="submit"
            >
              <Sparkles size={20} aria-hidden />
              {ai.busy ? "Finding equipment…" : "Find equipment"}
            </Button>
          </form>
        </>
      ) : (
        <div className="finder-results">
          <h2 ref={heading} tabIndex={-1}>
            Equipment to explore
          </h2>
          <div className="finder-goal">
            <p>
              {result.goal ||
                "Review these equipment categories for your situation."}
            </p>
          </div>
          {result.categories.length ? (
            <section>
              <h3>Suggested equipment</h3>
              <div className="finder-category-grid">
                {result.categories.map((item) => (
                  <article className="finder-category-card" key={item.category}>
                    <Image
                      src={item.image}
                      alt={`${item.category} category illustration`}
                      width={320}
                      height={320}
                      sizes="(min-width:768px) 200px, 70vw"
                    />
                    <div className="finder-category-copy">
                      <h4>{item.category}</h4>
                      <ul>
                        {item.bullets.map((text, i) => (
                          <li key={i}>{text}</li>
                        ))}
                      </ul>
                      <Link
                        className="secondary finder-action"
                        href={`/equipment?category=${encodeURIComponent(item.category)}`}
                        aria-label={`Explore options: ${item.category}`}
                      >
                        Explore options
                        <ArrowRight size={18} aria-hidden />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : (
            <p role="status">
              No clear equipment categories yet. Add detail about the activities
              you need help with, or browse equipment manually.
            </p>
          )}
          <section className="finder-next">
            <h3>Next step</h3>
            <p>{result.nextStep}</p>
          </section>
          <Button
            className="finder-action"
            variant="secondary"
            type="button"
            onClick={() => {
              ai.clear();
              setConsent(false);
              requestAnimationFrame(() => input.current?.focus());
            }}
          >
            Edit description
          </Button>
        </div>
      )}
      {ai.busy && (
        <p role="status" className="ai-loading">
          Exploring equipment options…
        </p>
      )}
      {ai.error && (
        <p role="alert" className="safety-note">
          {ai.error}
        </p>
      )}
      <p className="finder-limitation">
        Suggestions are for planning, not clinical advice.
      </p>
      <Link className="secondary finder-action" href="/equipment">
        Browse equipment
      </Link>
    </AIPanel>
  );
}
