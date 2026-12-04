import type { ResearchDossier } from '@aircraft/registry';

/** A deep, treatise-style research panel for one aircraft. */
export function DossierPanel({ dossier }: { dossier: ResearchDossier }) {
  const p = dossier.performance;
  return (
    <div className="dossier">
      <div className="dossier-era">
        <span className="dossier-era-label">{dossier.eraContext.label}</span>
      </div>

      <section className="dossier-section">
        <h4>Structure & Materials</h4>
        <p>{dossier.structure}</p>
        <p className="dossier-sub">{dossier.eraContext.materials}</p>
      </section>

      <section className="dossier-section">
        <h4>Design Notes</h4>
        <p>{dossier.designNotes}</p>
      </section>

      <section className="dossier-section">
        <h4>Operations & Flight</h4>
        <p>{dossier.operations}</p>
        <p className="dossier-sub">{dossier.operationsDetail}</p>
        <p className="dossier-sub">Navigation: {dossier.eraContext.navigation}</p>
      </section>

      <section className="dossier-section">
        <h4>Handling & Flight Dynamics</h4>
        <p>{dossier.handling}</p>
      </section>

      <section className="dossier-section">
        <h4>Mechanism & Power</h4>
        <p><b>Mechanism:</b> {dossier.mechanism}</p>
        <p><b>Power:</b> {dossier.power}</p>
        <p className="dossier-sub">{dossier.eraContext.propulsion}</p>
      </section>

      <section className="dossier-section">
        <h4>Systems</h4>
        <div className="dossier-chips">
          {dossier.systems.map((s) => <span key={s} className="dossier-chip">{s}</span>)}
        </div>
      </section>

      <section className="dossier-section">
        <h4>Abilities</h4>
        <div className="dossier-chips">
          {dossier.abilities.map((a) => <span key={a} className="dossier-chip ability">{a}</span>)}
        </div>
      </section>

      <section className="dossier-section">
        <h4>Barriers & Limits</h4>
        <ul className="dossier-list">
          {dossier.barriers.map((b) => <li key={b}>{b}</li>)}
        </ul>
      </section>

      <section className="dossier-section">
        <h4>Performance</h4>
        <dl className="dossier-perf">
          <dt>Mass</dt><dd>{p.massKg.toLocaleString()} kg</dd>
          <dt>Wing area</dt><dd>{p.wingAreaM2.toLocaleString()} m²</dd>
          <dt>Thrust</dt><dd>{p.thrustN.toLocaleString()} N</dd>
          <dt>Stall</dt><dd>{p.stallKt} kt</dd>
          <dt>Cruise</dt><dd>{p.cruiseKt} kt</dd>
          <dt>V<sub>NE</sub></dt><dd>{p.vneKt} kt</dd>
        </dl>
      </section>

      <section className="dossier-section">
        <h4>Records & Milestones</h4>
        <p className="dossier-record">{dossier.records}</p>
      </section>
    </div>
  );
}
