/** Input guide only: labels show entered values, never estimate from an image. */
export function RoomMeasurementGuide({
  width,
  depth,
}: {
  width?: number;
  depth?: number;
}) {
  const label = (v: number | undefined, fallback: string) =>
    typeof v === "number" && Number.isFinite(v) && v > 0 && v <= 10000
      ? `${Number(v.toFixed(2))} cm`
      : fallback;
  return (
    <figure className="room-measure-guide">
      <svg
        viewBox="0 0 240 174"
        role="img"
        aria-label="Measure the clear room width horizontally and depth vertically"
      >
        <rect
          x="54"
          y="35"
          width="146"
          height="112"
          rx="3"
          fill="var(--soft-sand)"
          stroke="var(--sand)"
          strokeWidth="7"
        />
        <path
          d="M52 23H202M52 18V28M202 18V28M33 33V150M28 33H38M28 150H38"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1.5"
        />
        <path
          d="M54 146h36v-36a36 36 0 0 0-36 36Z"
          fill="var(--background)"
          stroke="var(--sand)"
        />
        <text
          x="127"
          y="14"
          textAnchor="middle"
          fontSize="12"
          fill="var(--foreground)"
        >
          {label(width, "Room width")}
        </text>
        <text
          transform="translate(17 92) rotate(-90)"
          textAnchor="middle"
          fontSize="12"
          fill="var(--foreground)"
        >
          {label(depth, "Room depth")}
        </text>
      </svg>
      <figcaption className="sr-only">
        Schematic input guide, not a measured floor plan.
      </figcaption>
    </figure>
  );
}
