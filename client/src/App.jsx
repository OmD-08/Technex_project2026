import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard, Pill, Users, CalendarClock, HeartPulse, Utensils,
  ShieldAlert, FolderLock, Activity, FileBarChart2, Lock,
  Sun, Moon, UserCircle2, Menu, X, ArrowLeft, LogIn, Home, Building2
} from 'lucide-react';
import { apiRequest } from './api/client';
import { TRANSLATIONS } from './i18n/translations';
import { Preloader } from './components/MotionEffects';
import ModeSelector from './components/ModeSelector';
import HospitalPortal from './components/HospitalPortal';
import AuthModal from './components/AuthModal';
import DashboardTab from './components/DashboardTab';
import MedicationsTab from './components/MedicationsTab';
import DutiesTab from './components/DutiesTab';
import RoutinesTab from './components/RoutinesTab';
import VitalsTab from './components/VitalsTab';
import HealthPlanTab from './components/HealthPlanTab';
import EmergencyTab from './components/EmergencyTab';
import DocumentsTab from './components/DocumentsTab';
import ActivityTab from './components/ActivityTab';
import ReportsTab from './components/ReportsTab';
import PrivacyTab from './components/PrivacyTab';
import CookieBanner from './components/CookieBanner';

export default function App() {
  const [appMode, setAppMode] = useState(null); // null (initial chooser) | 'household' | 'hospital'
  const [activeTab, setActiveTab] = useState('dashboard');
  const [theme, setTheme] = useState(() => localStorage.getItem('caresync_theme') || 'light');
  const [elderlyMode, setElderlyMode] = useState(() => localStorage.getItem('caresync_elderly') === 'true');
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [members, setMembers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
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
      const [dash, mems, me] = await Promise.all([
        apiRequest('/api/dashboard'),
        apiRequest('/api/auth/members'),
        apiRequest('/api/auth/me'),
      ]);
      setDashboard(dash);
      setMembers(mems);
      setCurrentUser(me.user);
    } catch (err) {
      notify(err.message);
    }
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
        { id: 'medications', label: t.nav.medications, icon: Pill, badge: counters.missedMeds || counters.lowStockMeds || null, danger: Boolean(counters.missedMeds) },
        { id: 'duties', label: t.nav.duties, icon: Users, badge: counters.pendingDuties || null },
        { id: 'routines', label: t.nav.routines, icon: CalendarClock, badge: counters.upcomingAppointments || null },
      ],
    },
    {
      label: 'Health & Safety',
      items: [
        { id: 'vitals', label: t.nav.vitals, icon: HeartPulse },
        { id: 'health', label: t.nav.health, icon: Utensils },
        { id: 'emergency', label: t.nav.emergency, icon: ShieldAlert, badge: counters.activeSOS || null, danger: Boolean(counters.activeSOS) },
        { id: 'documents', label: t.nav.documents, icon: FolderLock },
      ],
    },
    {
      label: 'Records & Privacy',
      items: [
        { id: 'activity', label: t.nav.activity, icon: Activity },
        { id: 'reports', label: t.nav.reports, icon: FileBarChart2 },
        { id: 'privacy', label: t.nav.privacy, icon: Lock },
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

  return (
    <div className="app-shell">
      <Preloader />

      {/* Initial Household vs Hospital Mode Selector */}
      {!appMode ? (
        <ModeSelector
          theme={theme}
          onSelect={(mode) => {
            setAppMode(mode);
            setActiveTab('dashboard');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
        />
      ) : (
        <>
          {/* Minimal Top Bar with Left 3-Line Drawer Toggle */}
          <header className={`fit-nav ${scrolled ? 'scrolled' : ''}`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              {appMode === 'household' && (
                <button
                  className="left-menu-btn"
                  onClick={() => setDrawerOpen(true)}
                  aria-label="Open navigation menu"
                  title="Open navigation menu"
                >
                  <Menu size={20} />
                </button>
              )}
              <button
                type="button"
                className="brand-logo-btn"
                onClick={() => {
                  if (appMode === 'hospital') {
                    setAppMode(null);
                  } else {
                    goTo('dashboard', { resetScroll: true });
                  }
                }}
                aria-label="Care Pilot Home"
              >
                <img
                  src={theme === 'dark' ? '/care-pilot-logo-light.png' : '/care-pilot-logo.png'}
                  alt="Care Pilot"
                  className="brand-logo-img"
                />
              </button>

              {/* Quick Switcher Pill: Household / Hospital */}
              <div className="mode-pill-switch" role="group" aria-label="Care environment mode">
                <button
                  type="button"
                  className={`mode-pill-opt ${appMode === 'household' ? 'active' : ''}`}
                  onClick={() => {
                    setAppMode('household');
                    setActiveTab('dashboard');
                  }}
                >
                  <Home size={13} /> Household
                </button>
                <button
                  type="button"
                  className={`mode-pill-opt ${appMode === 'hospital' ? 'active' : ''}`}
                  onClick={() => {
                    setAppMode('hospital');
                    setDrawerOpen(false);
                  }}
                >
                  <Building2 size={13} /> Hospital
                </button>
              </div>
            </div>

            <div className="fit-nav-pills">
              <button
                type="button"
                className="fit-pill"
                onClick={() => openAuth('auth')}
              >
                <LogIn size={14} /> Sign In / Sign Up
              </button>

              <button
                type="button"
                className="fit-pill"
                onClick={() => openAuth('accounts')}
                title="Switch or manage family accounts"
              >
                <UserCircle2 size={15} />
                {currentUser ? `Accounts (${currentUser.name.split(' ')[0]})` : 'Accounts'}
              </button>

              {appMode === 'household' && (
                <button
                  type="button"
                  className="fit-pill sos-nav-btn"
                  onClick={() => goTo('emergency')}
                  title="Emergency SOS & Rescue Guides"
                >
                  <ShieldAlert size={14} /> SOS
                </button>
              )}

              <button
                type="button"
                className="theme-icon-btn"
                onClick={() => setTheme((v) => (v === 'light' ? 'dark' : 'light'))}
                title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              >
                {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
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
        <main className="main-content" key={`${appMode}-${activeTab}`}>
          {appMode === 'hospital' ? (
            <HospitalPortal
              notify={notify}
              onSwitchToHousehold={() => {
                setAppMode('household');
                setActiveTab('dashboard');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          ) : (
            <>
              {activeTab !== 'dashboard' && (
                <div className="page-back-bar">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={goBackHome}>
                    <ArrowLeft size={15} /> Back to Home
                  </button>
                  {currentNavItem && (
                    <span className="badge badge-neutral">{currentNavItem.label}</span>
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
              {activeTab === 'medications' && (
                <MedicationsTab lang={lang} onDataChanged={refreshCore} notify={notify} />
              )}
              {activeTab === 'duties' && (
                <DutiesTab members={members} onDataChanged={refreshCore} notify={notify} />
              )}
              {activeTab === 'routines' && (
                <RoutinesTab members={members} lang={lang} onDataChanged={refreshCore} notify={notify} />
              )}
              {activeTab === 'vitals' && (
                <VitalsTab onDataChanged={refreshCore} notify={notify} />
              )}
              {activeTab === 'health' && (
                <HealthPlanTab onDataChanged={refreshCore} notify={notify} />
              )}
              {activeTab === 'emergency' && (
                <EmergencyTab lang={lang} onDataChanged={refreshCore} notify={notify} />
              )}
              {activeTab === 'documents' && (
                <DocumentsTab notify={notify} />
              )}
              {activeTab === 'activity' && (
                <ActivityTab notify={notify} />
              )}
              {activeTab === 'reports' && (
                <ReportsTab notify={notify} />
              )}
              {activeTab === 'privacy' && (
                <PrivacyTab currentUser={currentUser} onMembersUpdated={refreshCore} notify={notify} />
              )}
            </>
          )}
        </main>
      </div>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <div>
            <strong>Care Pilot</strong> — {appMode === 'hospital' ? 'Hospital & Geriatric Facility Edition' : 'Home-Based Elder Care Coordination & Daily Assistance'}
          </div>
          <div className="site-footer-links">
            <span>© {new Date().getFullYear()} Care Pilot. All rights reserved.</span>
            <button type="button" className="footer-link-btn" onClick={() => setAppMode(null)}>
              Switch Mode
            </button>
            <button type="button" className="footer-link-btn" onClick={() => openAuth('auth')}>
              Sign In / Sign Up
            </button>
            <button type="button" className="footer-link-btn" onClick={() => openAuth('accounts')}>
              Accounts
            </button>
            <button type="button" className="footer-link-btn" onClick={() => setCookieVisible(true)}>
              Cookie Preferences
            </button>
          </div>
        </div>
      </footer>
        </>
      )}

      {showAuthModal && (
        <AuthModal
          key={authModalTab}
          initialTab={authModalTab}
          members={members}
          currentUser={currentUser}
          onClose={() => setShowAuthModal(false)}
          onAuthSuccess={(user, updatedMembers) => {
            if (user) setCurrentUser(user);
            if (Array.isArray(updatedMembers)) setMembers(updatedMembers);
            refreshCore();
          }}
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

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
