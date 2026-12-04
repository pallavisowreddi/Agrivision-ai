import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import { isDemoMode } from '../../services/api';

export default function MainLayout() {
  const demoMode = isDemoMode();
  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#03140e' }}>
      {/* Demo mode banner */}
      {demoMode && <div className="demo-banner">
        ⚠ DEMO MODE ACTIVE — Academic B.Tech Deep Learning Project · Results are illustrative
      </div>}

      {/* Navbar — positioned below the demo banner */}
      <Navbar demoMode={demoMode} />

      {/* Page content — padding-top to clear fixed navbar + banner */}
      <main className="flex-1" style={{ paddingTop: demoMode ? '100px' : '74px' }}>
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}
