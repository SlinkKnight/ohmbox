"use client";

import { getResistorBands } from "@/lib/resistor-colors";

export function ResistorBands({ ohms }: { ohms?: number }) {
  if (!ohms || ohms <= 0) return null;
  const bands = getResistorBands(ohms);
  const title = `Faixas: ${bands.map((b) => b.name).join(" · ")}`;

  return (
    <span className="resistor-chip" title={title} aria-label={title}>
      <span className="resistor-lead" />
      <span className="resistor-body">
        {bands.map((band, idx) => (
          <span
            key={idx}
            className="resistor-band"
            style={{
              backgroundColor: band.hex,
              borderLeft: band.border ? `1px solid ${band.border}` : undefined,
              borderRight: band.border ? `1px solid ${band.border}` : undefined,
            }}
          />
        ))}
      </span>
      <span className="resistor-lead" />
    </span>
  );
}
