"use client";
import { useSessionState } from "../spatial/active-session";
import Link from "next/link";
import { Sparkles, ChevronDown } from "lucide-react";
import { usePlan } from "../spatial/use-plan";
import { ProductInfo } from "../planning/product-info";
import { selectableEquipment } from "../spatial/store";
import { discoveryPlan } from "./contracts";
import {
  discoveryCategories,
  discoveryConflict,
  inferCategories,
  inferredRoom,
  type DiscoveryCategory,
  type DiscoveryRoom,
} from "./discovery-intent";
import { useAI } from "./use-ai";
import { AIPanel, AIState, Lines } from "./shared";
import { Disclosure } from "../planning/visual-ui";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { Button } from "@/components/ui/button";
function previewText(text: string) {
  if (text.length <= 180) return text;
  const cut = text.lastIndexOf(" ", 180);
  return text.slice(0, cut > 110 ? cut : 180) + "…";
}
export function Discovery() {
  const { plan } = usePlan();
  const ai = useAI("discover-equipment");
  const [need, setNeed] = useSessionState("discovery" + ":need", ""),
    [room, setRoom] = useSessionState<DiscoveryRoom | "">(
      "discovery" + ":room",
      "",
    ),
    [categories, setCategories] = useSessionState<DiscoveryCategory[]>(
      "discovery" + ":categories",
      [],
    ),
    [terms, setTerms] = useSessionState<"Not decided" | "Rent" | "Purchase">(
      "discovery" + ":terms",
      "Not decided",
    ),
    [budget, setBudget] = useSessionState("discovery" + ":budget", ""),
    [consent, setConsent] = useSessionState("discovery" + ":consent", false);
  const conflict = discoveryConflict(need, room || undefined, categories);
  const requested = categories.length ? categories : inferCategories(need);
  return (
    <AIPanel
      entry
      title="Find equipment with AI"
      className="equipment-discovery"
    >
      <p>Tell us your needs and explore suitable equipment options.</p>
      <div className="discovery-examples" aria-label="Example needs">
        {[
          {
            label: "Hospital bed",
            prompt: "Plan space for a hospital bed in a bedroom",
          },
          {
            label: "Home mobility",
            prompt: "Find a wheelchair for use at home",
          },
          {
            label: "Bathroom support",
            prompt: "Explore a commode chair for the bathroom",
          },
        ].map((example) => (
          <button
            className="chip discovery-example"
            type="button"
            key={example.label}
            onClick={() => {
              setNeed(example.prompt);
              setCategories(inferCategories(example.prompt));
              setRoom(inferredRoom(example.prompt) ?? "");
              ai.clear();
            }}
          >
            {example.label}
          </button>
        ))}
      </div>
      <form
        className="discovery-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!consent || conflict || !need.trim() || ai.busy) return;
          void ai.run({
            text: need,
            room: room || undefined,
            discovery: {
              categories: requested,
              activity: "",
              terms,
              budget: budget ? Number(budget) : undefined,
            },
            plan: discoveryPlan(plan),
          });
        }}
      >
        <label className="block text-small">
          What do you need help with?
          <textarea
            className="field min-h-24"
            required
            placeholder="e.g. Preparing a bedroom for my elderly mother after discharge."
            maxLength={1200}
            value={need}
            onChange={(e) => {
              setNeed(e.target.value);
              ai.clear();
            }}
          />
        </label>
        <fieldset>
          <legend className="text-small font-medium">
            Equipment (optional)
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {discoveryCategories
              .filter((category) =>
                selectableEquipment(plan).some(
                  (item) => item.category === category,
                ),
              )
              .map((category) => (
                <button
                  key={category}
                  type="button"
                  aria-pressed={categories.includes(category)}
                  className="chip"
                  onClick={() => {
                    setCategories((old) =>
                      old.includes(category)
                        ? old.filter((x) => x !== category)
                        : [...old, category],
                    );
                    ai.clear();
                  }}
                >
                  {category}
                </button>
              ))}
          </div>
        </fieldset>
        <label className="text-small">
          Where will you use it?
          <select
            className="field"
            value={room}
            onChange={(e) => {
              setRoom(e.target.value as DiscoveryRoom | "");
              ai.clear();
            }}
          >
            <option value="">Select room (optional)</option>
            {["Bedroom", "Living room", "Bathroom", "Other"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <details className="discovery-preferences">
          <summary>
            Budget &amp; preferences
            <ChevronDown size={18} aria-hidden />
          </summary>
          <div className="discovery-preferences-fields">
            <label className="text-small">
              Rent or purchase
              <select
                className="field"
                value={terms}
                onChange={(e) => {
                  setTerms(e.target.value as typeof terms);
                  ai.clear();
                }}
              >
                {["Not decided", "Rent", "Purchase"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label className="block text-small">
              Budget in RM (optional)
              <input
                className="field"
                type="number"
                min="0"
                max="1000000"
                value={budget}
                onChange={(e) => {
                  setBudget(e.target.value);
                  ai.clear();
                }}
              />
            </label>
          </div>
        </details>
        {conflict && (
          <p role="alert" className="text-small font-medium">
            {conflict}
          </p>
        )}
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
          disabled={!consent || ai.busy || !!conflict || !need.trim()}
          type="submit"
        >
          <Sparkles size={20} aria-hidden />
          Find equipment
        </Button>
      </form>
      <AIState busy={ai.busy} error={ai.error} available={!!ai.data} />
      {ai.data && (
        <>
          {ai.data.recommendations.length === 0 && (
            <p className="text-small font-medium">
              No matching equipment suggestions yet. Clarify your needs or
              browse equipment manually.
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {ai.data.recommendations.map((r, i) => {
              const item = selectableEquipment(plan).find(
                (x) => x.id === r.equipmentId,
              );
              if (
                !item ||
                (requested.length &&
                  !requested.some((category) => item.category === category))
              )
                return null;
              return (
                <article className="ai-result-card" key={i}>
                  <EquipmentThumbnail
                    id={item.id}
                    image={item.referenceImage}
                    name={item.custom ? item.name : undefined}
                  />
                  <h3 className="mt-2 font-semibold">{item.name}</h3>
                  <ProductInfo id={item.id} compact />
                  <p className="text-caption text-muted">{item.category}</p>
                  <p className="my-2 text-small">{previewText(r.reason)}</p>
                  {r.reason.length > 180 && (
                    <Disclosure title="Read full suggestion">
                      <p>{r.reason}</p>
                    </Disclosure>
                  )}
                  {r.considerations.length > 0 && (
                    <p className="text-caption text-muted">
                      {previewText(r.considerations[0])}
                    </p>
                  )}
                  {(r.considerations.length > 1 ||
                    r.considerations[0]?.length > 180) && (
                    <Disclosure title="More planning considerations">
                      <Lines
                        title="Considerations to review"
                        items={r.considerations}
                      />
                    </Disclosure>
                  )}
                  <Link
                    className="secondary mt-3"
                    href={
                      item.custom
                        ? `/equipment/custom?equipment=${item.id}`
                        : `/equipment/${item.id}`
                    }
                  >
                    Explore equipment
                  </Link>
                </article>
              );
            })}
          </div>
          <Disclosure title="Before you choose">
            <Lines title="Confirm before choosing" items={ai.data.confirm} />
            <Lines
              title="Questions for supplier or care team"
              items={ai.data.questions}
            />
          </Disclosure>
          <Link className="secondary" href="/equipment/custom">
            Add custom equipment
          </Link>
        </>
      )}
    </AIPanel>
  );
}
