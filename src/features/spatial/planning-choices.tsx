"use client";
import {
  Box,
  MoveHorizontal,
  PackageOpen,
  HelpCircle,
  FoldVertical,
} from "lucide-react";
import type { SpatialMeasurements, DoorwayInput } from "./types";
export function PositionIllustration({
  value,
  extra = false,
}: {
  value: "auto" | "original" | "rotated";
  extra?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 120 82"
      aria-hidden="true"
      className="position-illustration"
    >
      <rect
        x="5"
        y="5"
        width="110"
        height="72"
        rx="7"
        fill="var(--background)"
        stroke="var(--accent)"
        strokeWidth="2"
      />
      {extra && (
        <rect
          x="27"
          y="12"
          width="66"
          height="58"
          rx="6"
          fill="var(--seafoam)"
          stroke="var(--accent)"
          strokeDasharray="4 3"
        />
      )}
      {value !== "rotated" && (
        <g>
          <rect
            x="45"
            y="19"
            width="30"
            height="44"
            rx="4"
            fill="var(--sand)"
            stroke="var(--accent)"
            strokeWidth="2"
          />
          <path d="M49 28h22" stroke="var(--accent)" />
        </g>
      )}
      {value !== "original" && (
        <g>
          <rect
            x="38"
            y="26"
            width="44"
            height="30"
            rx="4"
            fill={value === "auto" ? "none" : "var(--sand)"}
            stroke="var(--accent)"
            strokeWidth="2"
            strokeDasharray={value === "auto" ? "4 3" : undefined}
          />
          <path d="M73 30v22" stroke="var(--accent)" />
        </g>
      )}
    </svg>
  );
}
export function ModeChoices({
  value,
  onChange,
}: {
  value: SpatialMeasurements["mode"];
  onChange: (value: "basic" | "advanced") => void;
}) {
  return (
    <fieldset className="illustrated-choices mode-choices">
      <legend>What would you like to check?</legend>
      {[
        {
          value: "basic" as const,
          title: "Equipment only",
          description:
            "Check whether the equipment itself fits in your available space.",
        },
        {
          value: "advanced" as const,
          title: "Equipment + extra space",
          description:
            "Include space around it for movement, assistance or daily use.",
        },
      ].map((choice) => (
        <label
          className="illustrated-choice"
          key={choice.value}
          data-selected={(value ?? "basic") === choice.value}
        >
          <input
            type="radio"
            className="sr-only"
            name="planning-mode"
            value={choice.value}
            checked={(value ?? "basic") === choice.value}
            onChange={() => onChange(choice.value)}
          />
          <PositionIllustration
            value="original"
            extra={choice.value === "advanced"}
          />
          <span>
            <strong>{choice.title}</strong>
            <span>{choice.description}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
export function OrientationChoices({
  value,
  onChange,
}: {
  value: SpatialMeasurements["orientation"];
  onChange: (value: "auto" | "original" | "rotated") => void;
}) {
  return (
    <fieldset className="illustrated-choices orientation-choices">
      <legend>How would you position it?</legend>
      {[
        {
          value: "auto" as const,
          title: "Try both directions",
          description: "Automatically check both positions. Recommended.",
        },
        {
          value: "original" as const,
          title: "Position A",
          description: "Original position.",
        },
        {
          value: "rotated" as const,
          title: "Position B",
          description: "Turned sideways.",
        },
      ].map((choice) => (
        <label
          className="illustrated-choice"
          key={choice.value}
          data-selected={(value ?? "auto") === choice.value}
        >
          <input
            type="radio"
            className="sr-only"
            name="equipment-orientation"
            value={choice.value}
            checked={(value ?? "auto") === choice.value}
            onChange={() => onChange(choice.value)}
          />
          <PositionIllustration value={choice.value} />
          <span>
            <strong>{choice.title}</strong>
            <span>{choice.description}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
export function TransportChoices({
  value,
  onChange,
}: {
  value: DoorwayInput["configuration"] | "unknown";
  onChange: (value: DoorwayInput["configuration"] | "unknown") => void;
}) {
  return (
    <fieldset className="illustrated-choices transport-choices">
      <legend>How will it enter your home?</legend>
      {[
        {
          value: "assembled" as const,
          title: "As shown",
          description: "The equipment stays fully assembled.",
          Icon: Box,
        },
        {
          value: "folded" as const,
          title: "Folded",
          description: "The equipment is folded before entering.",
          Icon: FoldVertical,
        },
        {
          value: "disassembled" as const,
          title: "Taken apart",
          description: "The equipment travels in separate pieces.",
          Icon: PackageOpen,
        },
        {
          value: "custom" as const,
          title: "Other arrangement",
          description: "A different supplier-confirmed transport setup.",
          Icon: MoveHorizontal,
        },
        {
          value: "unknown" as const,
          title: "I'm not sure yet",
          description: "Confirm the transport arrangement with your supplier.",
          Icon: HelpCircle,
        },
      ].map(({ Icon, ...choice }) => (
        <label
          className="illustrated-choice"
          key={choice.value}
          data-selected={value === choice.value}
        >
          <input
            required
            type="radio"
            className="sr-only"
            name="transport-arrangement"
            value={choice.value}
            checked={value === choice.value}
            onChange={() => onChange(choice.value)}
          />
          <Icon size={28} aria-hidden="true" />
          <span>
            <strong>{choice.title}</strong>
            <span>{choice.description}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
