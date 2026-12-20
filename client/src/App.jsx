import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard, Users, CalendarClock, Sunrise,
  ShieldAlert, FolderLock, Watch,
  Sun, Moon, UserCircle2, Menu, X, ArrowLeft, ArrowUp, LogOut, PhoneCall
} from 'lucide-react';
import { apiRequest, setToken } from './api/client';
import { TRANSLATIONS } from './i18n/translations';
import { Preloader } from './components/MotionEffects';
import AuthModal from './components/AuthModal';
import DashboardTab from './components/DashboardTab';
import DutiesTab from './components/DutiesTab';
import DailyRoutineTab from './components/DailyRoutineTab';
import RoutinesTab from './components/RoutinesTab';
import EmergencyTab from './components/EmergencyTab';
import DocumentsTab from './components/DocumentsTab';
import AppleWatchCard from './components/AppleWatchCard';
import FloatingChatbot from './components/FloatingChatbot';
import CookieBanner from './components/CookieBanner';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [theme, setTheme] = useState(() => localStorage.getItem('caresync_theme') || 'light');
  const [elderlyMode, setElderlyMode] = useState(() => localStorage.getItem('caresync_elderly') === 'true');
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [members, setMembers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('auth');
  const [cookieVisible, setCookieVisible] = useState(() => !localStorage.getItem('carepilot_cookie_consent'));
  const [toast, setToast] = useState('');
  const homeScrollYRef = useRef(0);

  function openAuth(tab) {
    setAuthModalTab(tab);
    setShowAuthModal(true);
  }

  const lang = 'en';
  const t = TRANSLATIONS.en;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('caresync_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-elderly', String(elderlyMode));
    localStorage.setItem('caresync_elderly', String(elderlyMode));
  }, [elderlyMode]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function notify(message) {
    setToast(message);
    window.clearTimeout(window.__toastTimer);
    window.__toastTimer = window.setTimeout(() => setToast(''), 3400);
  }

  async function refreshCore() {
    try {
      const me = await apiRequest('/api/auth/me');
      if (!me.user) {
        setCurrentUser(null);
        setDashboard(null);
        setMembers([]);
        setAuthChecked(true);
        return;
      }
      setCurrentUser(me.user);
      const [dash, mems] = await Promise.all([
        apiRequest('/api/dashboard'),
        apiRequest('/api/auth/members'),
      ]);
      setDashboard(dash);
      setMembers(mems);
    } catch (err) {
      if (String(err.message).includes('401') || String(err.message).toLowerCase().includes('sign in')) {
        setToken('');
        setCurrentUser(null);
        setDashboard(null);
        setMembers([]);
      } else {
        notify(err.message);
      }
    } finally {
      setAuthChecked(true);
    }
  }

  function handleSignOut() {
    setToken('');
    setCurrentUser(null);
    setDashboard(null);
    setMembers([]);
    setActiveTab('dashboard');
    notify('Signed out of your family workspace.');
  }

  useEffect(() => {
    refreshCore();
  }, []);

  const counters = dashboard?.counters || {};

  const navGroups = [
    {
      label: 'Daily Care',
      items: [
        { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
        { id: 'daily-routine', label: 'Daily Routine', icon: Sunrise },
        { id: 'duties', label: t.nav.duties, icon: Users, badge: counters.pendingDuties || null },
        { id: 'routines', label: 'Doctor Appointments', icon: CalendarClock, badge: counters.upcomingAppointments || null },
      ],
    },
    {
      label: 'Devices & Records',
      items: [
        { id: 'watch', label: 'Apple Watch Monitor', icon: Watch },
        { id: 'documents', label: t.nav.documents, icon: FolderLock },
      ],
    },
  ];

  const allNavItems = navGroups.flatMap((g) => g.items);
  const currentNavItem = allNavItems.find((i) => i.id === activeTab);

  function goTo(tabId, { resetScroll = false } = {}) {
    if (activeTab === 'dashboard' && tabId !== 'dashboard') {
      homeScrollYRef.current = window.scrollY;
    }
    if (tabId === 'dashboard' && resetScroll) {
      homeScrollYRef.current = 0;
    }
    setActiveTab(tabId);
    setDrawerOpen(false);
    if (tabId !== 'dashboard' || resetScroll) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function goBackHome() {
    const savedY = homeScrollYRef.current;
    setActiveTab('dashboard');
    setDrawerOpen(false);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, behavior: 'auto' });
      });
    });
  }

  if (authChecked && !currentUser) {
    return (
      <div className="app-shell">
        <Preloader />
        <AuthModal
          fullScreen
          theme={theme}
          initialTab="auth"
          initialView="signin"
          members={[]}
          currentUser={null}
          onAuthSuccess={(user) => {
            setCurrentUser(user);
            refreshCore();
          }}
          notify={notify}
        />
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Preloader />

      {/* Minimal Top Bar with Left 3-Line Drawer Toggle */}
      <header className={`fit-nav ${scrolled ? 'scrolled' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <button
            className="left-menu-btn"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            title="Open navigation menu"
          >
            <Menu size={20} />
          </button>
          <button
            type="button"
            className="brand-logo-btn"
            onClick={() => goTo('dashboard', { resetScroll: true })}
            aria-label="Care Pilot Home"
          >
            <img
              src={theme === 'dark' ? '/care-pilot-logo-light.png' : '/care-pilot-logo.png'}
              alt="Care Pilot"
              className="brand-logo-img"
            />
          </button>
        </div>

        <div className="fit-nav-pills">
          {dashboard?.elder?.primaryDoctor?.phone && (
            <a
              href={`tel:${dashboard.elder.primaryDoctor.phone}`}
              className="fit-pill"
              style={{ textDecoration: 'none' }}
              title={`Call ${dashboard.elder.primaryDoctor.name}`}
            >
              <PhoneCall size={14} /> {dashboard.elder.primaryDoctor.name}
            </a>
          )}

          <button
            type="button"
            className="fit-pill"
            onClick={() => openAuth('accounts')}
            title="Switch or manage family accounts"
          >
            <UserCircle2 size={15} />
            {currentUser ? `Accounts (${currentUser.name.split(' ')[0]})` : 'Accounts'}
          </button>

          <button
            type="button"
            className="fit-pill"
            onClick={handleSignOut}
            title="Sign out of your family workspace"
          >
            <LogOut size={14} /> Sign Out
          </button>

          <button
            type="button"
            className="fit-pill sos-nav-btn"
            onClick={() => goTo('emergency')}
            title="Emergency SOS & Rescue Guides"
          >
            <ShieldAlert size={14} /> SOS
          </button>

          <button
            type="button"
            className="fit-pill"
            onClick={() => setTheme((v) => (v === 'light' ? 'dark' : 'light'))}
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            aria-label={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
          </button>
        </div>
      </header>

      {/* Slide-out Left Navigation Drawer (opens only when tapped) */}
      {drawerOpen && (
        <>
          <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)} />
          <aside className="side-drawer" role="dialog" aria-modal="true" aria-label="Navigation menu">
            <div className="drawer-header">
              <button
                type="button"
                className="brand-logo-btn"
                onClick={() => goTo('dashboard', { resetScroll: true })}
                aria-label="Care Pilot Home"
              >
                <img
                  src={theme === 'dark' ? '/care-pilot-logo-light.png' : '/care-pilot-logo.png'}
                  alt="Care Pilot"
                  className="brand-logo-img"
                />
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => setDrawerOpen(false)} aria-label="Close navigation">
                <X size={16} />
              </button>
            </div>
            {navGroups.map((group) => (
              <React.Fragment key={group.label}>
                <div className="nav-section-label">{group.label}</div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                      onClick={() => goTo(item.id, { resetScroll: item.id === 'dashboard' })}
                    >
                      <span className="nav-item-left">
                        <Icon size={17} />
                        <span>{item.label}</span>
                      </span>
                      {item.badge ? (
                        <span className={`nav-badge ${item.danger ? 'danger' : ''}`}>{item.badge}</span>
                      ) : null}
                    </button>
                  );
                })}
              </React.Fragment>
            ))}
          </aside>
        </>
      )}

      {/* Full-Width Clean Main Workspace */}
      <div className="workspace">
        <main className="main-content" key={activeTab}>
          {activeTab !== 'dashboard' && (
            <div className="page-back-bar">
              <button type="button" className="btn btn-secondary btn-sm" onClick={goBackHome}>
                <ArrowLeft size={15} /> Back to Home
              </button>
              {(currentNavItem || activeTab === 'emergency') && (
                <span className="badge badge-neutral">
                  {currentNavItem ? currentNavItem.label : 'Emergency SOS'}
                </span>
              )}
            </div>
          )}
          {activeTab === 'dashboard' && (
            <DashboardTab
              dashboard={dashboard}
              t={t}
              lang={lang}
              onNavigate={goTo}
              onOpenSOS={() => goTo('emergency')}
              onDataChanged={refreshCore}
              notify={notify}
            />
          )}
          {activeTab === 'duties' && (
            <DutiesTab members={members} onDataChanged={refreshCore} notify={notify} />
          )}
          {activeTab === 'daily-routine' && (
            <DailyRoutineTab members={members} lang={lang} onDataChanged={refreshCore} notify={notify} />
          )}
          {activeTab === 'routines' && (
            <RoutinesTab members={members} lang={lang} onDataChanged={refreshCore} notify={notify} />
          )}
          {activeTab === 'emergency' && (
            <EmergencyTab lang={lang} onDataChanged={refreshCore} notify={notify} />
          )}
          {activeTab === 'documents' && (
            <DocumentsTab notify={notify} />
          )}
          {activeTab === 'watch' && (
            <AppleWatchCard onDataChanged={refreshCore} notify={notify} />
          )}
        </main>

        {/* Back to Top placed cleanly at the bottom of the page above the footer */}
        <div className="page-end-top-wrap no-print">
          <button
            type="button"
            className="page-end-top-btn"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Back to top"
          >
            <ArrowUp size={15} /> Back to Top
          </button>
        </div>
      </div>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <div>
            <strong>Care Pilot</strong> — Home-Based Elder Care Coordination & Daily Assistance
          </div>
          <div className="site-footer-links">
            <span>© {new Date().getFullYear()} Care Pilot. All rights reserved.</span>
            <button type="button" className="footer-link-btn" onClick={() => setCookieVisible(true)}>
              Cookie Preferences
            </button>
          </div>
        </div>
      </footer>

      {showAuthModal && (
        <AuthModal
          key={authModalTab}
          theme={theme}
          initialTab={authModalTab}
          members={members}
          currentUser={currentUser}
          onClose={() => setShowAuthModal(false)}
          onAuthSuccess={(user, updatedMembers) => {
            setCurrentUser(user || null);
            if (Array.isArray(updatedMembers)) setMembers(updatedMembers);
            refreshCore();
          }}
          onSignOut={handleSignOut}
          notify={notify}
        />
      )}

      <CookieBanner
        visible={cookieVisible}
        onAccept={() => {
          localStorage.setItem('carepilot_cookie_consent', 'all');
          setCookieVisible(false);
          notify('Cookie preferences saved.');
        }}
        onEssentialOnly={() => {
          localStorage.setItem('carepilot_cookie_consent', 'essential');
          setCookieVisible(false);
          notify('Essential-only cookies saved.');
        }}
        onDismiss={() => {
          localStorage.setItem('carepilot_cookie_consent', 'dismissed');
          setCookieVisible(false);
        }}
      />

      <FloatingChatbot lang={lang} notify={notify} />

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
