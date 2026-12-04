import { z } from "zod";
import { outputs, type AIAction, type AIResults } from "./contracts";
export class AIValidationError extends Error {
  constructor(public code: "schema" | "output") {
    super(code);
  }
}
const guarantee =
  /medically safe|clinically suitable|guaranteed (?:to )?(?:fit|delivery)|(?:layout|room|plan|equipment)\s+(?:is|will be)\s+(?:safe|ready|accessible)\b|safe to use|certified accessible|clinically verified|medically (?:required|necessary) (?:clearance|allowance)/i;
const structural =
  /\b(?:widen|enlarge|demolish|rebuild)\b.{0,35}\b(?:doorway|door|wall|opening)\b|\bremove\s+(?:(?:the|a|an|existing|internal|partition|load-bearing)\s+){0,3}(?:door(?:way)?|wall)\b|\b(?:doorway|wall)\b.{0,25}\b(?:widen|demolish|rebuild)\b|\bstructural(?:ly)?\s+(?:modif\w*|alter\w*)\b/i;
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object")
    return Object.values(value).flatMap(strings);
  return [];
}
/** Numeric labels are allowed only in layout text, never as geometric input. */
export function safeLayoutText(
  text: string,
  orientation: "original" | "rotated" | "qualitative",
) {
  let rest = text.normalize("NFKC").replace(/\boption\s*[1-3]\b/gi, "option");
  if (orientation === "original")
    rest = rest.replace(
      /\b0\s*(?:°|degrees?\b|deg\b)/gi,
      "original orientation",
    );
  if (orientation === "rotated")
    rest = rest.replace(
      /\b90\s*(?:°|degrees?\b|deg\b)/gi,
      "rotated orientation",
    );
  return (
    !/\p{N}/u.test(rest) &&
    !guarantee.test(text) &&
    !structural.test(text) &&
    !/\b(?:one|two|three|four|five|six|seven|eight|nine|ten|ninety|hundred|thousand)\b(?:[ -]\w+){0,3}\s+(?:centimet(?:er|re)s?|millimet(?:er|re)s?|met(?:er|re)s?|inches|feet|cm|mm)\b/i.test(
      text,
    )
  );
}
export function validateAIOutput<K extends AIAction>(
  action: K,
  raw: unknown,
): AIResults[K] {
  if (action === "recommend-layout") {
    const envelope = z
      .object({
        options: z.array(z.unknown()).min(1).max(3),
        limitations: outputs["recommend-layout"].shape.limitations,
      })
      .strict()
      .safeParse(raw);
    if (!envelope.success) throw new AIValidationError("schema");
    const item = outputs["recommend-layout"].shape.options.element.strict();
    const options: AIResults["recommend-layout"]["options"] = [];
    for (const candidate of envelope.data.options) {
      const parsed = item.safeParse(candidate);
      if (
        parsed.success &&
        strings(parsed.data).every((s) =>
          safeLayoutText(s, parsed.data.orientation),
        ) &&
        !options.some((o) => o.orientation === parsed.data.orientation)
      )
        options.push(parsed.data);
    }
    if (!options.length) throw new AIValidationError("output");
    const limitations = envelope.data.limitations.filter((s) =>
      safeLayoutText(s, "qualitative"),
    );
    if (
      options.length !== envelope.data.options.length ||
      limitations.length !== envelope.data.limitations.length
    ) {
      limitations.splice(4);
      limitations.push(
        "Some optional suggestions could not be validated and were omitted.",
      );
    }
    return outputs["recommend-layout"].parse({
      options,
      limitations,
    }) as AIResults[K];
  }
  const parsed = outputs[action].safeParse(raw);
  if (!parsed.success) throw new AIValidationError("schema");
  if (strings(parsed.data).some((s) => guarantee.test(s)))
    throw new AIValidationError("output");
  if (["spatial-advice", "summarise-report"].includes(action)) {
    if (
      strings(parsed.data).some(
        (s) =>
          !safeLayoutText(
            s.replace(/\b0\s*(?:°|degrees?\b|deg\b)/gi, "original orientation"),
            "rotated",
          ),
      )
    )
      throw new AIValidationError("output");
  }
  if (
    action === "analyse-room" &&
    strings(parsed.data).some((s) =>
      /\d(?:\.\d+)?\s*(?:cm\b|mm\b|m\b|met(?:er|re)s?\b|inches\b|feet\b|ft\b|厘米|毫米)|\b[xy]\s*[:=]\s*\d/i.test(
        s,
      ),
    )
  )
    throw new AIValidationError("output");
  // Lists are concise and de-duplicated; source measurements themselves are left intact.
  const dedupe = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.every((x) => typeof x === "string")
        ? [...new Set(v.map((s) => s.trim()))]
        : v.map(dedupe)
      : v && typeof v === "object"
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dedupe(x)]))
        : v;
  return outputs[action].parse(dedupe(parsed.data)) as AIResults[K];
}
/** Recover only a bounded JSON layout envelope after SDK structured validation fails. No raw data is logged. */
export function recoverLayoutResponse(error: unknown) {
  const e = error as { name?: string; text?: string };
  if (
    !e?.name?.includes("NoObject") ||
    typeof e.text !== "string" ||
    e.text.length > 20000
  )
    throw error;
  let raw: unknown;
  try {
    raw = JSON.parse(e.text);
  } catch {
    throw new AIValidationError("schema");
  }
  return validateAIOutput("recommend-layout", raw);
}
