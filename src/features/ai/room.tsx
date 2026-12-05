"use client";
import {
  Camera,
  Upload,
  Trash2,
  Pencil,
  Eye,
  Ruler,
  ArrowRight,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useSessionState } from "../spatial/active-session";
import { useAI, useAIState } from "./use-ai";
import { AIPanel } from "./shared";
import { prepareAIImage } from "./image";
import { compactRoomResult, roomInsightParts } from "./room-insights";
import { publicPlan, type AIResults } from "./contracts";
import { usePlan } from "../spatial/use-plan";

export function RoomAnalysis({
  id,
  onContinue,
}: {
  id: string;
  onContinue: () => void;
}) {
  const { plan } = usePlan();
  const ai = useAI("analyse-room", id);
  const local = useAIState();
  const container = useRef<HTMLDivElement>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [image, setImage] = useSessionState(`room:${id}:image`, "");
  const [room, setRoom] = useSessionState<
    "Bedroom" | "Living room" | "Bathroom" | "Other"
  >(`room:${id}:room`, "Bedroom");
  const [consent, setConsent] = useSessionState(`room:${id}:consent`, false);
  function continuePlanning() {
    const panel = container.current?.querySelector("details");
    if (panel) panel.open = false;
    onContinue();
  }
  return (
    <div ref={container}>
      <AIPanel
        title="Understand your room with AI"
        className="room-analysis"
        icon={<Camera size={20} aria-hidden />}
      >
        {!ai.data && (
          <>
            <p>Find what to check and where to measure for your equipment.</p>
            <label className="room-field-label">
              Room type
              <select
                className="field"
                value={room}
                disabled={ai.busy}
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
            <RoomPhoto
              value={image}
              disabled={ai.busy}
              onPreparing={setPhotoBusy}
              onChange={(value) => {
                setImage(value);
                ai.clear();
              }}
            />
            <div>
              <label className="room-check">
                <input
                  type="checkbox"
                  checked={consent}
                  disabled={ai.busy}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                <span>
                  I agree to send this photo and planning inputs to external AI
                  via Vercel AI Gateway.
                </span>
              </label>
              <p className="room-secondary">
                Avoid personal or medical information. RUANG does not save
                photos.
              </p>
            </div>
            <Button
              className="room-primary"
              type="button"
              disabled={!consent || !image || ai.busy || photoBusy}
              onClick={() =>
                void ai.run({
                  image,
                  room,
                  equipmentId: id,
                  plan: publicPlan(plan, [id]),
                })
              }
            >
              {ai.busy ? "Analysing room…" : "Analyse room"}
            </Button>
          </>
        )}
        {ai.busy && <p role="status">Looking at your room…</p>}
        {ai.error && (
          <p role="alert" className="safety-note">
            {ai.error}
          </p>
        )}
        {ai.data && (
          <RoomReview
            key={ai.requestKey.current}
            data={ai.data}
            onContinue={continuePlanning}
            onChangePhoto={() => {
              ai.clear();
              setConsent(false);
            }}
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
        {local.warning && <p role="alert">{local.warning}</p>}
        <p className="room-secondary room-limit">
          Photo-based suggestions are not physical measurements or safety
          assessments.
        </p>
      </AIPanel>
    </div>
  );
}

function RoomPhoto({
  value,
  onChange,
  disabled,
  onPreparing,
}: {
  onPreparing: (busy: boolean) => void;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const upload = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function choose(file?: File) {
    if (!file) return;
    setBusy(true);
    onPreparing(true);
    setError("");
    try {
      onChange(await prepareAIImage(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Photo could not be read.");
    } finally {
      setBusy(false);
      onPreparing(false);
    }
  }
  const unavailable = busy || disabled;
  return (
    <section className="room-photo" aria-label="Room photo">
      <input
        ref={upload}
        hidden
        aria-label="Upload room photo"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={unavailable}
        onChange={(e) => {
          void choose(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {value ? (
        <>
          <div
            className="room-photo-preview"
            role="img"
            aria-label="Selected room photo preview"
            style={{ backgroundImage: `url(${value})` }}
          />
          <div className="room-photo-actions">
            <Button
              variant="secondary"
              type="button"
              disabled={unavailable}
              onClick={() => upload.current?.click()}
            >
              <Pencil size={18} aria-hidden />
              Change photo
            </Button>
            <button
              className="room-icon"
              type="button"
              aria-label="Delete photo"
              title="Delete photo"
              disabled={unavailable}
              onClick={() => {
                onChange("");
                setError("");
              }}
            >
              <Trash2 size={20} aria-hidden />
            </button>
          </div>
        </>
      ) : (
        <>
          <h3>Add a room photo</h3>
          <div className="room-upload-actions">
            <Button
              className="room-primary"
              type="button"
              disabled={unavailable}
              onClick={() => upload.current?.click()}
            >
              <Upload size={20} aria-hidden />
              Upload photo
            </Button>
          </div>
          <p className="room-secondary">JPEG, PNG or WebP · Up to 10 MB</p>
        </>
      )}
      {busy && <p role="status">Preparing photo…</p>}
      {error && (
        <p role="alert" className="text-error">
          {error}
        </p>
      )}
    </section>
  );
}

function RoomReview({
  data,
  onSave,
  onContinue,
  onChangePhoto,
}: {
  onChangePhoto: () => void;
  data: AIResults["analyse-room"];
  onSave: (items: string[]) => boolean;
  onContinue: () => void;
}) {
  const concise = compactRoomResult(data);
  const items = [...concise.concerns, ...concise.observations].slice(0, 3);
  const [confirmed, setConfirmed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <div className="room-insights">
      <h2 ref={heading} tabIndex={-1}>
        Your room insights
      </h2>
      <div className="room-finding">
        <strong>Main finding</strong>
        <p>{concise.description}</p>
      </div>
      <section>
        <h3>Things to check</h3>
        <h4 className="room-furniture-heading">
          <Eye size={20} aria-hidden />
          Furniture nearby
        </h4>
        {items.length ? (
          <ul className="room-check-list">
            {items.map((text, i) => (
              <li key={i}>{roomInsightParts(text).description}</li>
            ))}
          </ul>
        ) : (
          <p className="room-secondary">
            No furniture observations are available from this photo.
          </p>
        )}
      </section>
      {!!concise.measure.length && (
        <section>
          <h3>Where to measure</h3>
          <ul className="room-insight-list">
            {concise.measure.map((text, i) => {
              const { title, description } = roomInsightParts(
                text,
                "Measurement location",
              );
              return (
                <li key={i} className="room-measure-row">
                  <Ruler size={21} aria-hidden />
                  <div>
                    <h4>{title}</h4>
                    <p>{description}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <section className="room-next">
        <ArrowRight size={22} aria-hidden />
        <div>
          <h3>Next step</h3>
          <p>
            {concise.preparation[0] ||
              "Measure the empty floor area where your equipment will go."}
          </p>
        </div>
      </section>
      <label className="room-check">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
        />
        <span>I&apos;ve reviewed these observations.</span>
      </label>
      <div className="room-result-actions">
        <Button
          className="room-result-button"
          type="button"
          disabled={!confirmed}
          onClick={() => {
            if (onSave(items)) onContinue();
          }}
        >
          Save &amp; continue
        </Button>
        <Button
          className="room-result-button"
          variant="secondary"
          type="button"
          onClick={onContinue}
        >
          Continue without saving
        </Button>
        <Button
          className="room-result-button"
          variant="secondary"
          type="button"
          onClick={onChangePhoto}
        >
          Change photo or room type
        </Button>
      </div>
    </div>
  );
}
