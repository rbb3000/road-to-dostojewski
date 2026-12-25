"use client";

import { RussianHear } from "@/components/RussianText";
import type { Course } from "@/lib/types";

export function FiguresClient({ figures }: { figures: Course["figures"] }) {
  return (
    <div className="stack">
      <h1>Figuren</h1>
      {figures.map((figure) => (
        <section key={figure.id} className="stack">
          <RussianHear text={figure.name} />
          <div className="figure-forms">
            {figure.forms.map((form) => (
              <RussianHear key={form} text={form} />
            ))}
          </div>
          <p className="muted">{figure.note}</p>
        </section>
      ))}
    </div>
  );
}
