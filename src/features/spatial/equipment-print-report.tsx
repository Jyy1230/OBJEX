import Image from "next/image";
import { findEquipment, priceLabel } from "../planning/catalogue";
import { supplierUrlForEquipment } from "../planning/supplier-url";
import type { AIResults } from "../ai/contracts";
import { reportData, REPORT_LIMITATION } from "./report-data";
import { basis, spaceSentence } from "./footprint";
import { SpatialDiagram } from "./diagrams";

/** A document-only view of the same scoped saved facts; never renders controls. */
export function EquipmentPrintReport({
  data,
  summary,
}: {
  data: ReturnType<typeof reportData>;
  summary?: AIResults["summarise-report"];
}) {
  const entry = data.entries[0];
  if (!entry) return null;
  const m = entry.measurements;
  const product = findEquipment(entry.id);
  const supplier = product?.research?.supplier || entry.equipment.supplier;
  const url = supplierUrlForEquipment(entry.id);
  const dimensions = (width?: number, length?: number) =>
    `${width ?? "—"} × ${length ?? "—"} cm`;
  return (
    <article
      className="equipment-print-report"
      aria-label="Printable equipment report"
    >
      <header className="print-report-header">
        <div className="print-report-brand">
          <Image
            src="/logo.svg"
            alt="RUANG"
            width={172}
            height={48}
            unoptimized
            loading="eager"
          />
          <p>
            {new Intl.DateTimeFormat("en-MY", {
              dateStyle: "long",
              timeZone: "Asia/Kuala_Lumpur",
            }).format(new Date(data.createdAt))}
          </p>
        </div>
        <p className="print-report-kicker">Equipment planning report</p>
        <h1>{entry.equipment.name}</h1>
      </header>
      <section className="print-report-section print-equipment-details">
        <h2>Equipment details</h2>
        <div className="print-equipment-profile">
          {entry.image && (
            <Image
              src={entry.image}
              alt={entry.equipment.name}
              width={112}
              height={96}
              unoptimized
              loading="eager"
            />
          )}
          <div>
            <p>
              <strong>Category:</strong> {entry.equipment.category}
            </p>
            <p>
              <strong>Saved status:</strong>{" "}
              <span
                className={`print-fit-status ${entry.status === "Fits" ? "fit-yes" : entry.status === "Does not fit" ? "fit-no" : "fit-missing"}`}
              >
                {entry.status}
              </span>
            </p>
            {data.preferred && (
              <p>
                <strong>Preference:</strong> {data.preferred}
              </p>
            )}
          </div>
        </div>
      </section>
      <section className="print-report-section">
        <h2>Recorded measurements</h2>
        <table className="print-measurements">
          <tbody>
            <tr>
              <th scope="row">Equipment width × length</th>
              <td>{dimensions(m.width, m.depth)}</td>
            </tr>
            <tr>
              <th scope="row">Equipment height</th>
              <td>{m.height !== undefined ? `${m.height} cm` : "—"}</td>
            </tr>
            <tr>
              <th scope="row">Room width × length</th>
              <td>{dimensions(m.roomWidth, m.roomDepth)}</td>
            </tr>
          </tbody>
        </table>
        <p className="print-report-note">{basis(m)}</p>
        <p className="print-report-note">
          <strong>Measurement source:</strong> {m.source || "—"} ·{" "}
          <strong>Source date:</strong> {m.sourceDate || "—"}
        </p>
      </section>
      <section className="print-report-section print-fit-section">
        <h2>Fit result &amp; room layout</h2>
        {entry.space ? (
          <div className="print-fit-layout">
            <div>
              <p>{spaceSentence(entry.space)}</p>
              <p className="print-report-note">
                Evaluated position:{" "}
                {entry.space.orientation === "rotated"
                  ? "Turned sideways"
                  : "Original position"}
                .
              </p>
            </div>
            <SpatialDiagram
              compact
              minimal
              id={entry.id}
              m={m}
              r={entry.space}
            />
          </div>
        ) : (
          <p>
            Not checked. A current footprint result is not available for these
            saved measurements.
          </p>
        )}
      </section>
      <section className="print-report-section">
        <h2>Price &amp; supplier</h2>
        <dl className="print-supplier-details">
          <div>
            <dt>Supplier</dt>
            <dd>{supplier || "Not available"}</dd>
          </div>
          <div>
            <dt>Indicative price</dt>
            <dd>{product?.research ? priceLabel(product) : "Not available"}</dd>
          </div>
          <div>
            <dt>Supplier website</dt>
            <dd>
              {url ? (
                <a href={url} rel="noopener noreferrer">
                  {url}
                </a>
              ) : (
                "Not available"
              )}
            </dd>
          </div>
        </dl>
        {product?.research && (
          <p className="print-report-note">
            Confirm current price and specifications with the supplier.
          </p>
        )}
      </section>
      {summary && (
        <section className="print-report-section print-saved-ai-summary">
          <h2>Saved AI preparation summary</h2>
          <p>{summary.overview}</p>
          <ul>
            {summary.steps.slice(0, 3).map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ul>
          <p className="print-report-note">AI-assisted · Review required</p>
        </section>
      )}
      <div className="print-report-ending">
        <section className="print-report-section">
          <h2>Next step</h2>
          <p>{entry.next}</p>
        </section>
        <footer className="print-report-footer">
          <p>{REPORT_LIMITATION}</p>
          <p>RUANG · Make room for care.</p>
        </footer>
      </div>
    </article>
  );
}
