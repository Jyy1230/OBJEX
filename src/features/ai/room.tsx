"use client";
import { Disclosure } from "../planning/visual-ui";
import { useSessionState } from "../spatial/active-session";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAI, useAIState } from "./use-ai";
import { AIPanel, Privacy, AIState, ImageInput, Lines } from "./shared";
import { publicPlan, type AIResults } from "./contracts";
import { usePlan } from "../spatial/use-plan";
import { contextPath } from "../planning/assets";
export function RoomAnalysis({ id }: { id: string }) {
  const { plan } = usePlan();
  const ai = useAI("analyse-room", id);
  const local = useAIState();
  const [image, setImage] = useSessionState(`room:${id}` + ":image", ""),
    [room, setRoom] = useSessionState<
      "Bedroom" | "Living room" | "Bathroom" | "Other"
    >(`room:${id}` + ":room", "Bedroom"),
    [consent, setConsent] = useSessionState(`room:${id}` + ":consent", false);
  return (
    <AIPanel
      title="Understand your room with AI"
      subtitle="Optional photo analysis"
    >
      <p className="text-small text-muted">
        Optional photo observations. No room scanning or physical measurements
        are inferred.
      </p>
      <label className="block text-small">
        Room type
        <select
          className="field"
          value={room}
          onChange={(e) => {
            setRoom(e.target.value as typeof room);
            ai.clear();
          }}
        >
          {["Bedroom", "Living room", "Bathroom", "Other"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <ImageInput
        label="Room photo"
        camera
        value={image}
        onChange={(s) => {
          setImage(s);
          ai.clear();
        }}
      />
      <p className="text-caption text-muted">
        {!image
          ? "Choose a clear room photo, or skip AI and enter measurements manually."
          : !consent
            ? "Consent is required to analyse this photo."
            : ai.busy
              ? "Room analysis is processing; duplicate submissions are disabled."
              : "Only tentative visible observations will be returned; confirm them against your room."}
      </p>
      <Privacy checked={consent} onChange={setConsent} />
      <Button
        type="button"
        disabled={!consent || !image || ai.busy}
        onClick={() =>
          void ai.run({
            image,
            room,
            equipmentId: id,
            plan: publicPlan(plan, [id]),
          })
        }
      >
        Analyse room photo
      </Button>
      <AIState busy={ai.busy} error={ai.error} available={!!ai.data} />
      {ai.data && (
        <RoomReview
          key={ai.requestKey.current}
          data={ai.data}
          onSave={(items) =>
            local.save({
              ...local.state,
              observations: {
                ...local.state.observations,
                [id]: { items, confirmedAt: new Date().toISOString() },
              },
            })
          }
        />
      )}
      <p className="text-caption text-muted">
        {local.state.observations[id]?.items.length ?? 0} user-confirmed
        observations saved on this device.
      </p>
      {local.state.observations[id] && (
        <button
          className="secondary"
          type="button"
          onClick={() => {
            const obs = { ...local.state.observations };
            delete obs[id];
            local.save({ ...local.state, observations: obs });
          }}
        >
          Remove saved observations
        </button>
      )}
      {local.warning && <p role="alert">{local.warning}</p>}
      <Link className="secondary" href={contextPath("/space-fit", id)}>
        Continue to Space Check
      </Link>
    </AIPanel>
  );
}
function RoomReview({
  data,
  onSave,
}: {
  data: AIResults["analyse-room"];
  onSave: (s: string[]) => boolean;
}) {
  const [items, setItems] = useState(
      [...data.observations, ...data.concerns].slice(0, 10),
    ),
    [confirmed, setConfirmed] = useState(false),
    [saved, setSaved] = useState(false);
  return (
    <div className="space-y-4">
      <p className="text-small">{data.description}</p>
      {items.map((x, i) => (
        <div className="flex items-start gap-2" key={i}>
          <label className="min-w-0 flex-1 text-caption">
            Observation {i + 1}
            <textarea
              className="field min-h-20"
              maxLength={450}
              value={x}
              onChange={(e) => {
                setItems(items.map((s, j) => (i === j ? e.target.value : s)));
                setConfirmed(false);
                setSaved(false);
              }}
            />
          </label>
          <button
            className="secondary !px-2"
            type="button"
            aria-label={`Dismiss observation ${i + 1}`}
            onClick={() => {
              setItems(items.filter((_, j) => j !== i));
              setConfirmed(false);
              setSaved(false);
            }}
          >
            ×
          </button>
        </div>
      ))}
      <Lines title="Areas to measure" items={data.measure} />
      <Disclosure title="Preparation suggestions & limitations">
        <Lines title="Preparation suggestions" items={data.preparation} />
        <Lines title="Uncertainties" items={data.limitations} />
      </Disclosure>
      <label className="flex min-h-11 gap-3 text-small">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
        />
        I reviewed these observations against my room.
      </label>
      <Button
        type="button"
        disabled={!confirmed}
        onClick={() => {
          setSaved(onSave(items.filter((s) => s.trim())));
        }}
      >
        Save confirmed observations
      </Button>
      {saved && (
        <p role="status">
          Observations saved locally. The photo was not saved.
        </p>
      )}
    </div>
  );
}
