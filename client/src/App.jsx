import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard, Pill, Users, CalendarClock, HeartPulse, Utensils,
  ShieldAlert, FolderLock, Activity, Sparkles, FileBarChart2, Lock,
  Sun, Moon, Type, UserCircle2, Menu, X
} from 'lucide-react';
import { apiRequest } from './api/client';
import { TRANSLATIONS } from './i18n/translations';
import { Preloader } from './components/MotionEffects';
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
import AssistantTab from './components/AssistantTab';
import ReportsTab from './components/ReportsTab';
import PrivacyTab from './components/PrivacyTab';
import FloatingChatbot from './components/FloatingChatbot';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [theme, setTheme] = useState(() => localStorage.getItem('caresync_theme') || 'light');
  const [elderlyMode, setElderlyMode] = useState(() => localStorage.getItem('caresync_elderly') === 'true');
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [members, setMembers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [toast, setToast] = useState('');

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
      label: 'Insights & Privacy',
      items: [
        { id: 'activity', label: t.nav.activity, icon: Activity },
        { id: 'assistant', label: t.nav.assistant, icon: Sparkles },
        { id: 'reports', label: t.nav.reports, icon: FileBarChart2 },
        { id: 'privacy', label: t.nav.privacy, icon: Lock },
      ],
    },
  ];

  function goTo(tabId) {
    setActiveTab(tabId);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
          <div className="fit-wordmark-clean" onClick={() => goTo('dashboard')}>
            <img
              src={theme === 'dark' ? '/care-pilot-logo-light.png' : '/care-pilot-logo.png'}
              alt="Care Pilot"
              className="nav-logo-img"
            />
          </div>
        </div>

        <div className="fit-nav-pills">
          <button
            className={`fit-pill ${elderlyMode ? 'active' : ''}`}
            onClick={() => setElderlyMode((v) => !v)}
            title="Large-Text Elderly Mode"
          >
            <Type size={15} /> {t.elderlyMode}
          </button>

          <button
            className="fit-pill"
            onClick={() => setTheme((v) => (v === 'light' ? 'dark' : 'light'))}
            title="Toggle Light / Dark Theme"
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            {theme === 'light' ? t.darkMode : t.lightMode}
          </button>

          <button className="fit-pill" onClick={() => setShowAuthModal(true)}>
            <UserCircle2 size={15} />
            {currentUser ? currentUser.name.split(' ')[0] : 'Caregiver'}
          </button>

          <button className="fit-pill sos-live" onClick={() => goTo('emergency')}>
            <ShieldAlert size={15} /> {t.sos}
          </button>
        </div>
      </header>

      {/* Slide-out Left Navigation Drawer (opens only when tapped) */}
      {drawerOpen && (
        <>
          <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)} />
          <aside className="side-drawer hover-group" role="dialog" aria-modal="true" aria-label="Navigation menu">
            <div className="drawer-header">
              <div className="drawer-logo-clean" onClick={() => goTo('dashboard')}>
                <img
                  src={theme === 'dark' ? '/care-pilot-logo-light.png' : '/care-pilot-logo.png'}
                  alt="Care Pilot"
                  className="drawer-logo-img"
                />
              </div>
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
                      className={`nav-item hover-group-item ${activeTab === item.id ? 'active' : ''}`}
                      onClick={() => goTo(item.id)}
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
          {activeTab === 'dashboard' && (
            <DashboardTab
              dashboard={dashboard}
              t={t}
              lang={lang}
              onNavigate={goTo}
              onOpenSOS={() => goTo('emergency')}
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
          {activeTab === 'assistant' && (
            <AssistantTab lang={lang} notify={notify} />
          )}
          {activeTab === 'reports' && (
            <ReportsTab notify={notify} />
          )}
          {activeTab === 'privacy' && (
            <PrivacyTab currentUser={currentUser} onMembersUpdated={refreshCore} notify={notify} />
          )}
        </main>
      </div>

      {showAuthModal && (
        <AuthModal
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

      <FloatingChatbot lang={lang} notify={notify} />

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
