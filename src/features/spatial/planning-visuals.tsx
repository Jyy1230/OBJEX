import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { displayCm } from "./workflow";
export function EquipmentSizeGuide({
  id,
  image,
  name,
}: {
  id: string;
  image?: string;
  name?: string;
}) {
  return (
    <figure className="equipment-size-guide">
      <EquipmentThumbnail
        id={id}
        image={image}
        name={name}
        className="measurement-equipment-art"
      />
      <svg viewBox="0 0 360 230" aria-hidden="true">
        <g stroke="var(--accent)" strokeWidth="2" fill="none">
          <path d="M57 174H277m-220-5v10m220-10v10M38 45v109m-5-109h10m-10 109h10M293 159l34-42m-39 38 10 8m24-50 10 8" />
        </g>
        <g fill="var(--foreground)" fontSize="13" fontWeight="600">
          <text x="164" y="195" textAnchor="middle">
            Width
          </text>
          <text
            x="22"
            y="105"
            transform="rotate(-90 22 105)"
            textAnchor="middle"
          >
            Height
          </text>
          <text
            x="313"
            y="154"
            transform="rotate(-48 313 154)"
            textAnchor="middle"
          >
            Length
          </text>
        </g>
      </svg>
      <figcaption>Schematic guide · Measure the actual equipment</figcaption>
    </figure>
  );
}
export function RoomSizeGuide() {
  return (
    <figure className="room-size-guide">
      <svg
        viewBox="0 0 360 235"
        role="img"
        aria-label="Schematic room: measure the clear floor width and length"
      >
        <path d="M32 87 185 28 329 91 181 158Z" fill="#EFDFCA" />
        <path d="M32 87V153l149 68v-63Z" fill="#D9C0A2" />
        <path d="M329 91v63l-148 67v-63Z" fill="#E7D4BD" />
        <path d="M32 87V34l153-27v21Z" fill="#F1E6D7" />
        <path d="M185 7v21l144 63V38Z" fill="#E3CBAF" />
        <path
          d="M62 154 174 205m-116-48 8-9m104 62 8-10M199 203l107-49m-110 44 6 10m100-60 8 10"
          stroke="#205D60"
          strokeWidth="2"
          fill="none"
        />
        <text
          x="107"
          y="188"
          fontSize="13"
          fill="#203B3D"
          transform="rotate(24 107 188)"
        >
          Width
        </text>
        <text
          x="251"
          y="188"
          fontSize="13"
          fill="#203B3D"
          transform="rotate(-25 251 188)"
        >
          Length
        </text>
      </svg>
      <figcaption>
        Schematic measurement guide · Not your room layout
      </figcaption>
    </figure>
  );
}
export function EquipmentSymbol({ category }: { category: string }) {
  const kind = category.toLowerCase();
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <g
        fill="var(--soft-sand)"
        stroke="var(--accent)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {kind.includes("bed") ? (
          <>
            <rect x="25" y="12" width="50" height="77" rx="5" />
            <rect x="30" y="18" width="40" height="18" rx="3" />
            <path d="M18 20v60m64-60v60" />
          </>
        ) : kind.includes("wheel") ? (
          <>
            <rect x="30" y="23" width="40" height="45" rx="6" />
            <path d="M20 28v47m60-47v47M38 70v15H27m35-15v15h11" />
          </>
        ) : kind.includes("walk") ? (
          <path d="M22 17v68m56-68v68M22 26h56M22 65h56" />
        ) : kind.includes("commode") ? (
          <>
            <rect x="25" y="18" width="50" height="67" rx="7" />
            <ellipse cx="50" cy="52" rx="16" ry="22" />
          </>
        ) : (
          <rect x="22" y="22" width="56" height="56" rx="5" />
        )}
      </g>
    </svg>
  );
}
export function AccessDirectionGuide({ category }: { category: string }) {
  return (
    <figure className="access-direction-guide">
      <span className="access-rear">↑ Back</span>
      <span className="access-left">Left ←</span>
      <EquipmentSymbol category={category} />
      <span className="access-right">→ Right</span>
      <span className="access-front">↓ Front</span>
      <figcaption>Sides are relative to the equipment · Illustration</figcaption>
    </figure>
  );
}
export function DoorMeasurementGuide({ width }: { width?: number }) {
  const valid =
    typeof width === "number" &&
    Number.isFinite(width) &&
    width > 0 &&
    width <= 10000;
  return (
    <figure className="door-measure-guide">
      <svg
        viewBox="0 0 300 180"
        role="img"
        aria-label="Measure the clear doorway opening, inside the frame"
      >
        <path
          d="M68 161V20h164v141"
          fill="none"
          stroke="var(--sand)"
          strokeWidth="17"
        />
        <path d="M85 153V36h130v117Z" fill="var(--soft-sand)" />
        <path
          d="M90 78h120m-120-5v10m120-10v10"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2"
        />
        <text
          x="150"
          y="64"
          textAnchor="middle"
          fontSize="17"
          fontWeight="600"
          fill="var(--accent)"
        >
          {valid ? `${displayCm(width)} cm` : "Clear opening"}
        </text>
      </svg>
      <figcaption>Measure inside the frame · Schematic</figcaption>
    </figure>
  );
}
export function MeasurementBars({
  available,
  required,
  labels = ["Available", "Required"],
}: {
  available: number;
  required: number;
  labels?: [string, string];
}) {
  const max = Math.max(available, required, 1);
  return (
    <dl className="measurement-bars" aria-label="Calculated width comparison">
      {[
        [labels[0], available],
        [labels[1], required],
      ].map(([label, value], i) => (
        <div key={String(label)}>
          <dt>{label}</dt>
          <span
            aria-hidden
            className={`measurement-bar ${i ? "required-bar" : ""}`}
          >
            <i style={{ width: `${(Number(value) / max) * 100}%` }} />
          </span>
          <dd>{displayCm(Number(value))} cm</dd>
        </div>
      ))}
    </dl>
  );
}
