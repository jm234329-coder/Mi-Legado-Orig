import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar/Sidebar';
import { Topbar } from '../components/Topbar/Topbar';
import { useTheme } from '../hooks/useTheme';

export function AppLayout() {
  useTheme();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  return (
    <>
      <Sidebar open={sidebarOpen} onNavigate={() => setSidebarOpen(false)} />
      <div
        className={'sidebar-backdrop' + (sidebarOpen ? ' sidebar-backdrop--visible' : '')}
        onClick={() => setSidebarOpen(false)}
      />
      <main className="main" id="mainContent">
        <Topbar onMenuClick={() => setSidebarOpen((v) => !v)} />
        <div className="content" id="screenContainer">
          <div className="screen active" key={location.pathname}>
            <Outlet />
          </div>
        </div>
      </main>
    </>
  );
}
