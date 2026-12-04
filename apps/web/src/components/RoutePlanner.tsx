import { useMemo, useState } from 'react';
import {
  AIRPORTS,
  routeSummary,
  assessLanding,
  landingAdvisory,
  type AircraftLimits,
} from '@aircraft/avdb';
import { RealWorldMap } from './map/RealWorldMap';

/**
 * Route Planner — pick an origin, a destination, and an aircraft class, and
 * Air Craft will (a) compute the true great-circle path over the map and
 * (b) run the "non-magical" infrastructure checks that tell you whether that
 * aircraft can actually land where it's going.
 */

const AIRCRAFT_CLASSES: Array<{ id: string; label: string; limits: AircraftLimits }> = [
  {
    id: 'regional',
    label: 'Regional Jet (E175 class)',
    limits: { maxLandingWeightLbs: 75_000, vRefKt: 128, minRangeNm: 1_500 },
  },
  {
    id: 'narrowbody',
    label: 'Narrowbody (737/A320)',
    limits: { maxLandingWeightLbs: 198_000, vRefKt: 138, minRangeNm: 3_000 },
  },
  {
    id: 'widebody',
    label: 'Widebody (747/A350)',
    limits: { maxLandingWeightLbs: 437_000, vRefKt: 172, minRangeNm: 7_000 },
  },
];

const iatas = Object.keys(AIRPORTS);

export function RoutePlanner() {
  const [fromIata, setFromIata] = useState('JFK');
  const [toIata, setToIata] = useState('HAP');
  const [craftId, setCraftId] = useState('widebody');

  const craft = AIRCRAFT_CLASSES.find((c) => c.id === craftId)!;
  const from = AIRPORTS[fromIata];
  const to = AIRPORTS[toIata];

  const summary = useMemo(() => routeSummary(from, to), [from, to]);

  // Approach weight: for the demo we model a 70% payload landing (heavy for
  // long-haul, light for regional) — swap in a fuel-planning model later.
  const approachWeight = Math.min(craft.limits.maxLandingWeightLbs, Math.round(craft.limits.maxLandingWeightLbs * 0.7));
  const assessment = useMemo(
    () => assessLanding(craft.limits, to, approachWeight, from.lat, from.lon),
    [craft.limits, to, approachWeight, from],
  );

  const advisory = landingAdvisory(assessment, to);

  return (
    <section className="route-planner">
      <div className="route-planner-hero">
        <h1>Route Planner</h1>
        <p>
          Fly the real world — from JFK to the nearest field (LaGuardia) or the farthest regional
          field (Albany). The great-circle path and the infrastructure checks are always real:
          a widebody will never be "magically" cleared onto a 5,900 ft regional strip.
        </p>
      </div>

      <div className="route-planner-body">
        <div className="route-controls">
          <label>
            From
            <select value={fromIata} onChange={(e) => setFromIata(e.target.value)}>
              {iatas.map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
          </label>
          <label>
            To
            <select value={toIata} onChange={(e) => setToIata(e.target.value)}>
              {iatas.map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
          </label>
          <label>
            Aircraft class
            <select value={craftId} onChange={(e) => setCraftId(e.target.value)}>
              {AIRCRAFT_CLASSES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="route-map-wrap">
          <MapForRoute
            summary={summary}
            from={{ iata: from.iata, lat: from.lat, lon: from.lon }}
            to={{ iata: to.iata, lat: to.lat, lon: to.lon }}
          />
        </div>

        <div className="route-stats">
          <div className="stat-card">
            <span>Great-circle distance</span>
            <b>{Math.round(summary.distanceNm).toLocaleString()} nm</b>
            <small>{Math.round(summary.distanceKm).toLocaleString()} km</small>
          </div>
          <div className="stat-card">
            <span>Initial bearing</span>
            <b>{Math.round(summary.initialBearingDeg).toString().padStart(3, '0')}°</b>
            <small>{from.iata} → {to.iata}</small>
          </div>
          <div className={`stat-card ${assessment.feasible ? 'ok' : 'fail'}`}>
            <span>Can it land?</span>
            <b>{assessment.feasible ? 'CLEARED' : 'REFUSED'}</b>
            <small>{to.name}</small>
          </div>
        </div>

        <div className={`atc-advisory ${assessment.feasible ? 'ok' : 'fail'}`}>
          <span className="atc-label">ATC</span>
          <p>{advisory}</p>
          {!assessment.feasible && (
            <ul>
              {assessment.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

// Local wrapper so the planner stays self-contained.
function MapForRoute({
  summary,
  from,
  to,
}: {
  summary: ReturnType<typeof routeSummary>;
  from: { iata: string; lat: number; lon: number };
  to: { iata: string; lat: number; lon: number };
}) {
  return <RealWorldMap waypoints={summary.waypoints} from={from} to={to} />;
}
