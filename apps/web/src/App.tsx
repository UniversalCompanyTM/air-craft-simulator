import { useState } from 'react';
import { useAuthStore } from './store/auth.store';
import { Hangar } from './components/Hangar';
import { Cockpit } from './components/Cockpit';
import { Academy } from './components/Academy';
import { RoutePlanner } from './components/RoutePlanner';
import { FleetTimeline } from './components/FleetTimeline';

type Route = 'hangar' | 'cockpit' | 'academy' | 'routes' | 'fleet';

export default function App() {
  const [route, setRoute] = useState<Route>('hangar');
  const [activeSpecId, setActiveSpecId] = useState<string | null>(null);
  const { user, profile, isDemoMode, signInWithGoogle, signOut } = useAuthStore();

  const nav = (r: Route) => {
    if (r === 'cockpit' && !activeSpecId) return;
    setRoute(r);
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark">✈</span>
          <span className="brand-name">Air Craft</span>
        </div>
        <nav className="app-nav">
          <button className={route === 'hangar' ? 'active' : ''} onClick={() => nav('hangar')}>
            Hangar
          </button>
          <button
            className={route === 'cockpit' ? 'active' : ''}
            onClick={() => nav('cockpit')}
            disabled={!activeSpecId}
          >
            Cockpit
          </button>
          <button className={route === 'routes' ? 'active' : ''} onClick={() => nav('routes')}>
            Routes
          </button>
          <button className={route === 'fleet' ? 'active' : ''} onClick={() => nav('fleet')}>
            Fleet
          </button>
          <button className={route === 'academy' ? 'active' : ''} onClick={() => nav('academy')}>
            Academy
          </button>
        </nav>
        <div className="auth-area">
          {user || isDemoMode ? (
            <div className="auth-signed-in">
              <span className="pilot-name">{profile?.displayName ?? 'Pilot'}</span>
              <span className="pilot-hours">{Math.floor((profile?.totalFlightHours ?? 0) / 3600)}h flown</span>
              <button className="auth-btn" onClick={signOut}>Sign out</button>
            </div>
          ) : (
            <button className="auth-btn primary" onClick={signInWithGoogle}>
              Sign in with Google
            </button>
          )}
        </div>
      </header>

      <main className="app-main">
        {route === 'hangar' && <Hangar onFly={(id) => { setActiveSpecId(id); setRoute('cockpit'); }} />}
        {route === 'cockpit' && activeSpecId && <Cockpit specId={activeSpecId} onBack={() => setRoute('hangar')} />}
        {route === 'routes' && <RoutePlanner />}
        {route === 'fleet' && (
          <FleetTimeline onFly={(id) => { setActiveSpecId(id); setRoute('cockpit'); }} />
        )}
        {route === 'academy' && <Academy />}
      </main>
    </div>
  );
}
