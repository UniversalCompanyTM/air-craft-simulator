import { useMemo, useState } from 'react';
import {
  AIRCRAFT,
  DOSSIERS,
  groupByEra,
  searchRecords,
  type AircraftRecord,
} from '@aircraft/registry';
import { DossierPanel } from './DossierPanel';

/**
 * Fleet Timeline — the year-by-year aviation museum.
 * Shows every aircraft from 1903 to today, grouped by era, with a detail
 * drawer for interior (systems), exterior (architecture), and abilities.
 */
export function FleetTimeline({ onFly }: { onFly?: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<AircraftRecord | null>(null);
  const [eraFilter, setEraFilter] = useState<string>('all');

  const visible = useMemo(() => {
    let list = searchRecords(AIRCRAFT, query);
    if (eraFilter !== 'all') list = list.filter((r) => r.era === eraFilter);
    return groupByEra(list).filter((g) => g.records.length > 0);
  }, [query, eraFilter]);

  return (
    <section className="fleet-timeline">
      <div className="fleet-hero">
        <h1>Aviation Through the Years</h1>
        <p>
          From a 12-second hop at Kitty Hawk in 1903 to Mach 6.7 and orbital-class
          rockets — {AIRCRAFT.length} aircraft, each classified by architecture,
          propulsion, systems, and abilities. Select any one to inspect it.
        </p>
        <div className="fleet-controls">
          <input
            className="fleet-search"
            placeholder="Search name, maker, system, ability…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select value={eraFilter} onChange={(e) => setEraFilter(e.target.value)}>
            <option value="all">All eras</option>
            <option value="pioneer">Pioneer (1903–1918)</option>
            <option value="interwar">Interwar (1919–1939)</option>
            <option value="ww2">World War II (1940–1945)</option>
            <option value="postwar">Post-War (1946–1959)</option>
            <option value="jet-age">Jet Age (1960–1979)</option>
            <option value="modern">Modern (1980–Present)</option>
            <option value="next-gen">Next-Gen / Experimental</option>
          </select>
        </div>
      </div>

      <div className="fleet-eras">
        {visible.map((group) => (
          <div key={group.era} className="fleet-era">
            <h2 className="fleet-era-label">{group.label}</h2>
            <div className="fleet-grid">
              {group.records.map((r) => (
                <button key={r.id} className="fleet-card" onClick={() => setSelected(r)}>
                  <div className="fleet-card-top">
                    <span className="fleet-year">{r.year}</span>
                    <span className="fleet-arch">{r.architecture.replace(/-/g, ' ')}</span>
                  </div>
                  <h3>{r.name}</h3>
                  <span className="fleet-maker">{r.maker}</span>
                  <p>{r.blurb}</p>
                  <div className="fleet-tags">
                    <span className="fleet-tag">{r.category.replace(/-/g, ' ')}</span>
                    <span className="fleet-tag">{r.propulsion.replace(/-/g, ' ')}</span>
                  </div>
                  {r.milestone && <span className="fleet-milestone">★ {r.milestone}</span>}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {selected && <FleetDetail record={selected} onClose={() => setSelected(null)} onFly={onFly} />}
    </section>
  );
}

function FleetDetail({ record, onClose, onFly }: { record: AircraftRecord; onClose: () => void; onFly?: (id: string) => void }) {
  const [tab, setTab] = useState<'overview' | 'dossier'>('overview');
  const dossier = useMemo(() => DOSSIERS.find((d) => d.id === record.id), [record.id]);
  const s = record.specs;
  return (
    <div className="fleet-detail-backdrop" onClick={onClose}>
      <aside className="fleet-detail" onClick={(e) => e.stopPropagation()}>
        <button className="fleet-close" onClick={onClose}>×</button>
        <div className="fleet-tabs">
          <button className={tab === 'overview' ? 'active' : ''} onClick={() => setTab('overview')}>Overview</button>
          <button className={tab === 'dossier' ? 'active' : ''} onClick={() => setTab('dossier')}>Research Dossier</button>
        </div>
        <span className="fleet-detail-year">{record.year}</span>
        <h2>{record.name}</h2>
        <span className="fleet-detail-maker">{record.maker}</span>
        <p className="fleet-detail-blurb">{record.blurb}</p>

        {record.milestone && <p className="fleet-detail-milestone">★ {record.milestone}</p>}

        {onFly && (
          <button className="fly-btn fleet-fly-btn" onClick={() => { onFly(record.id); onClose(); }}>
            Fly this aircraft (3D)
          </button>
        )}

        {tab === 'dossier' ? (
          dossier ? <DossierPanel dossier={dossier} /> : <p>No dossier available.</p>
        ) : (
          <>

        <h3>Exterior / Airframe</h3>
        <p className="fleet-detail-line">
          Architecture: <b>{record.architecture.replace(/-/g, ' ')}</b> · Category:{' '}
          <b>{record.category.replace(/-/g, ' ')}</b> · Propulsion:{' '}
          <b>{record.propulsion.replace(/-/g, ' ')}</b>
        </p>
        <dl className="fleet-spec-grid">
          {s.wingSpanM && <><dt>Wingspan</dt><dd>{s.wingSpanM} m</dd></>}
          {s.lengthM && <><dt>Length</dt><dd>{s.lengthM} m</dd></>}
          {s.crew && <><dt>Crew</dt><dd>{s.crew}</dd></>}
          {s.topSpeedKmh && <><dt>Top speed</dt><dd>{s.topSpeedKmh} km/h</dd></>}
          {s.rangeKm && <><dt>Range</dt><dd>{s.rangeKm.toLocaleString()} km</dd></>}
          {s.ceilingM && <><dt>Ceiling</dt><dd>{s.ceilingM.toLocaleString()} m</dd></>}
          {s.engines && <><dt>Engines</dt><dd>{s.engines}</dd></>}
        </dl>

        <h3>Interior / Systems</h3>
        <ul className="fleet-detail-list">
          {record.systems.map((x) => <li key={x}>{x}</li>)}
        </ul>

        <h3>Abilities & Roles</h3>
        <div className="fleet-detail-abilities">
          {record.abilities.map((x) => <span key={x} className="fleet-tag">{x}</span>)}
          {record.mission.map((x) => <span key={`m-${x}`} className="fleet-tag mission">{x.replace(/-/g, ' ')}</span>)}
        </div>

        {record.physicsSpecId && (
          <div className="fleet-detail-flyable">
            ✓ Flyable in the simulator (physics: {record.physicsSpecId})
          </div>
        )}
          </>
        )}
      </aside>
    </div>
  );
}
