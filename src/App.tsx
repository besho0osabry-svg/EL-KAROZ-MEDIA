import { useEffect, useState } from 'react';
import { ActiveRoute, Header } from './components/Header';
import { LandingPage } from './components/LandingPage';
import { RegistrationWizard } from './components/RegistrationWizard';
import { SystemGuide } from './components/SystemGuide';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DEFAULT_PORTAL_CONFIG } from './data/defaultConfig';
import { fetchPortalConfig } from './lib/portalService';
import { DepartmentKey, PortalConfig } from './types/portal';

function getInitialRoute(): ActiveRoute {
  if (typeof window === 'undefined') return 'home';
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view');
  if (view === 'register' || view === 'admin' || view === 'guide') {
    return view;
  }
  return 'home';
}

export default function App() {
  const [config, setConfig] = useState<PortalConfig>(DEFAULT_PORTAL_CONFIG);
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>(getInitialRoute);
  const [preselectedDept, setPreselectedDept] = useState<
    DepartmentKey | undefined
  >(undefined);

  useEffect(() => {
    fetchPortalConfig().then((loaded) => setConfig(loaded));
  }, []);

  const navigate = (route: ActiveRoute, sectionId?: string) => {
    setActiveRoute(route);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (route === 'home') {
        url.searchParams.delete('view');
      } else {
        url.searchParams.set('view', route);
      }
      window.history.replaceState({}, '', url.toString());
    }

    if (route === 'home' && sectionId) {
      setTimeout(() => {
        document
          .getElementById(sectionId)
          ?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStartRegistration = (dept?: DepartmentKey) => {
    setPreselectedDept(dept);
    navigate('register');
  };

  return (
    <ErrorBoundary>
      <div
        dir="rtl"
        className="min-h-screen bg-[#F4F7FA] text-[#14243A] flex flex-col"
      >
        <Header
          config={config}
          activeRoute={activeRoute}
          onNavigate={navigate}
        />

        <div className="flex-1">
          {activeRoute === 'home' && (
            <LandingPage
              config={config}
              onStartRegistration={handleStartRegistration}
              onOpenGuide={() => navigate('guide')}
              onOpenAdmin={() => navigate('admin')}
            />
          )}

          {activeRoute === 'register' && (
            <RegistrationWizard
              config={config}
              initialDepartment={preselectedDept}
              onBackHome={() => navigate('home')}
            />
          )}

          {activeRoute === 'admin' && (
            <AdminDashboard
              config={config}
              onConfigUpdated={(next) => setConfig(next)}
            />
          )}

          {activeRoute === 'guide' && (
            <SystemGuide
              onGoRegister={() => handleStartRegistration()}
              onGoAdmin={() => navigate('admin')}
            />
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
}
