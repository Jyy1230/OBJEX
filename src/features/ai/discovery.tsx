"use client";
import { useState } from "react";
import Link from "next/link";
import { usePlan } from "../spatial/use-plan";
import { allEquipment } from "../spatial/store";
import { discoveryPlan } from "./contracts";
import { useAI } from "./use-ai";
import { AIPanel, Privacy, AIState, Lines } from "./shared";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { Button } from "@/components/ui/button";
export function Discovery() {
  const { plan } = usePlan();
  const ai = useAI("discover-equipment");
  const [need, setNeed] = useState(""),
    [activity, setActivity] = useState(""),
    [room, setRoom] = useState("Bedroom"),
    [terms, setTerms] = useState("Not decided"),
    [budget, setBudget] = useState(""),
    [consent, setConsent] = useState(false);
  return (
    <AIPanel title="Not sure where to start? Find equipment with AI">
      <p className="text-small text-muted">
        Describe your planning needs in English, Bahasa Melayu or Mandarin.
        Browse manually at any time.
      </p>
      <p className="text-caption text-muted">
        Suggestions are categories to discuss with your care team, not clinical
        prescriptions.
      </p>
      <div className="flex flex-wrap gap-2">
        {[
          "Preparing a small bedroom for a parent returning home",
          "Merancang ruang untuk kerusi roda di rumah",
          "想为长辈准备卧室，需要先量哪些位置？",
        ].map((example) => (
          <button
            className="secondary !text-caption"
            type="button"
            key={example}
            onClick={() => {
              setNeed(example);
              ai.clear();
            }}
          >
            {example}
          </button>
        ))}
      </div>
      {!need.trim() && (
        <p className="text-caption text-muted">
          Choose an example or describe your space and daily activities. You can
          also browse Equipment manually.
        </p>
      )}
      <p className="text-caption text-muted">
        {!consent
          ? "Consent is needed before submitting to AI."
          : ai.busy
            ? "A request is processing; duplicate submissions are disabled."
            : "Enter your planning needs, then submit when ready."}
      </p>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void ai.run({
            text: `Home preparation: ${need}\nDaily activities: ${activity}\nRoom: ${room}\nRent or purchase: ${terms}\nBudget RM: ${budget || "Not provided"}`,
            plan: discoveryPlan(plan),
          });
        }}
      >
        <label className="block text-small">
          What are you preparing your home for?
          <textarea
            className="field min-h-24"
            required
            maxLength={1200}
            value={need}
            onChange={(e) => {
              setNeed(e.target.value);
              ai.clear();
            }}
          />
        </label>
        <label className="block text-small">
          Daily activities needing support (optional)
          <input
            className="field"
            maxLength={500}
            value={activity}
            onChange={(e) => {
              setActivity(e.target.value);
              ai.clear();
            }}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-small">
            Room
            <select
              className="field"
              value={room}
              onChange={(e) => {
                setRoom(e.target.value);
                ai.clear();
              }}
            >
              {["Bedroom", "Living room", "Bathroom", "Other"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label className="text-small">
            Rent or purchase
            <select
              className="field"
              value={terms}
              onChange={(e) => {
                setTerms(e.target.value);
                ai.clear();
              }}
            >
              {["Not decided", "Rent", "Purchase"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="block text-small">
          Optional budget in RM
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
        <Privacy checked={consent} onChange={setConsent} />
        <Button disabled={!consent || ai.busy} type="submit">
          Find equipment with AI
        </Button>
      </form>
      <AIState busy={ai.busy} error={ai.error} available={!!ai.data} />
      {ai.data && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {ai.data.recommendations.map((r, i) => {
              const item = allEquipment(plan).find(
                (x) => x.id === r.equipmentId,
              );
              if (!item) return null;
              return (
                <article
                  className="rounded-control border border-border p-4"
                  key={i}
                >
                  <EquipmentThumbnail
                    id={item.id}
                    image={item.referenceImage}
                    name={item.custom ? item.name : undefined}
                  />
                  <h3 className="mt-2 font-semibold">{item.category}</h3>
                  <p className="my-2 text-small">{r.reason}</p>
                  <Lines
                    title="Planning considerations"
                    items={r.considerations}
                  />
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
          <Lines title="Confirm before choosing" items={ai.data.confirm} />
          <Lines
            title="Questions for supplier or care team"
            items={ai.data.questions}
          />
          <Link className="secondary" href="/equipment/custom">
            Add custom equipment
          </Link>
        </>
      )}
    </AIPanel>
  );
}
