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
import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
            <button
              className="room-text-action"
              type="button"
              onClick={continuePlanning}
            >
              Skip AI for now
            </button>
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
        {ai.data && (
          <button
            type="button"
            className="room-text-action"
            onClick={() => {
              ai.clear();
              setConsent(false);
            }}
          >
            Change photo or room type
          </button>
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
  const upload = useRef<HTMLInputElement>(null),
    camera = useRef<HTMLInputElement>(null);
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
      <input
        ref={camera}
        hidden
        aria-label="Take room photo"
        type="file"
        accept="image/*"
        capture="environment"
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
              variant="secondary"
              type="button"
              disabled={unavailable}
              onClick={() => upload.current?.click()}
            >
              <Upload size={20} aria-hidden />
              Upload photo
            </Button>
            <Button
              variant="secondary"
              type="button"
              disabled={unavailable}
              onClick={() => camera.current?.click()}
            >
              <Camera size={20} aria-hidden />
              Take photo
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
}: {
  data: AIResults["analyse-room"];
  onSave: (items: string[]) => boolean;
  onContinue: () => void;
}) {
  const concise = compactRoomResult(data);
  const [items, setItems] = useState(() =>
    [...concise.concerns, ...concise.observations].map((text, id) => ({
      id,
      text,
    })),
  );
  const [confirmed, setConfirmed] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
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
      {!!items.length && (
        <section>
          <h3>Things to check</h3>
          <ul className="room-insight-list">
            {items.map((item) => {
              const { title, description } = roomInsightParts(item.text);
              return (
                <li key={item.id} className="room-insight-row">
                  <Eye size={21} aria-hidden />
                  {editing === item.id ? (
                    <div className="room-edit">
                      <label className="room-field-label">
                        Edit observation
                        <ObservationEditor value={draft} onChange={setDraft} />
                      </label>
                      <div className="room-edit-actions">
                        <Button
                          variant="secondary"
                          type="button"
                          disabled={!draft.trim()}
                          onClick={() => {
                            setItems(
                              items.map((x) =>
                                x.id === item.id
                                  ? { ...x, text: draft.trim() }
                                  : x,
                              ),
                            );
                            setEditing(null);
                            setConfirmed(false);
                          }}
                        >
                          Done
                        </Button>
                        <button
                          type="button"
                          className="room-text-action"
                          onClick={() => setEditing(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="room-insight-copy">
                        <h4>{title}</h4>
                        <p>{description}</p>
                      </div>
                      <div className="room-row-actions">
                        <button
                          className="room-icon"
                          type="button"
                          aria-label={`Edit ${title}`}
                          title={`Edit ${title}`}
                          onClick={() => {
                            setEditing(item.id);
                            setDraft(item.text);
                          }}
                        >
                          <Pencil size={19} aria-hidden />
                        </button>
                        <button
                          className="room-icon"
                          type="button"
                          aria-label={`Remove ${title}`}
                          title={`Remove ${title}`}
                          onClick={() => {
                            setItems(items.filter((x) => x.id !== item.id));
                            setConfirmed(false);
                            heading.current?.focus();
                          }}
                        >
                          <Trash2 size={19} aria-hidden />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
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
      <Button
        className="room-primary"
        type="button"
        disabled={!confirmed || editing !== null}
        onClick={() => {
          if (onSave(items.map((x) => x.text))) onContinue();
        }}
      >
        Save &amp; continue
      </Button>
      <button className="room-text-action" type="button" onClick={onContinue}>
        Continue without saving
      </button>
    </div>
  );
}
function ObservationEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    if (ref.current) {
      ref.current.style.height = "auto";
      ref.current.style.height = `${ref.current.scrollHeight}px`;
    }
  }, [value]);
  return (
    <textarea
      ref={ref}
      autoFocus
      className="field room-observation-editor"
      maxLength={450}
      rows={2}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
