import { CATALOG_LIST } from '@aircraft/physics';
import { useAuthStore } from '../store/auth.store';

interface HangarProps {
  onFly: (specId: string) => void;
}

export function Hangar({ onFly }: HangarProps) {
  const profile = useAuthStore((s) => s.profile);

  return (
    <section className="hangar">
      <div className="hangar-hero">
        <h1>Your Aircraft</h1>
        <p>
          Start with a forgiving trainer. Earn flight hours, complete the Academy,
          and work your way up to the heavies, the rotors, and beyond.
        </p>
        {profile && (
          <div className="hangar-stats">
            <span className="stat">
              <b>{profile.credits.toLocaleString()}</b> credits
            </span>
            <span className="stat">
              <b>{Math.floor(profile.totalFlightHours / 3600)}</b> flight hours
            </span>
          </div>
        )}
      </div>

      <div className="aircraft-grid">
        {CATALOG_LIST.map((spec) => {
          const owned = !profile || profile.ownedAircraftIds.includes(spec.id);
          return (
            <article key={spec.id} className={`aircraft-card ${owned ? '' : 'locked'}`}>
              <div className="aircraft-card-art" aria-hidden>
                <span className="aircraft-glyph">
                  {spec.category === 'helicopter' ? '🚁' : '✈️'}
                </span>
              </div>
              <div className="aircraft-card-body">
                <span className="aircraft-category">{spec.category}</span>
                <h2>{spec.name}</h2>
                <p className="aircraft-desc">{spec.description}</p>
                <dl className="aircraft-specs">
                  <div>
                    <dt>Cruise</dt>
                    <dd>{spec.cruiseSpeed} kt</dd>
                  </div>
                  <div>
                    <dt>Stall</dt>
                    <dd>{spec.stallSpeedClean} kt</dd>
                  </div>
                  <div>
                    <dt>V<sub>NE</sub></dt>
                    <dd>{spec.neverExceedSpeed} kt</dd>
                  </div>
                </dl>
                <button className="fly-btn" disabled={!owned} onClick={() => onFly(spec.id)}>
                  {owned ? 'Fly now' : 'Locked — earn credits'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
