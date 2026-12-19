import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard, Pill, Users, CalendarClock, HeartPulse, Utensils,
  ShieldAlert, FolderLock, Activity, Sparkles, FileBarChart2, Lock,
  Sun, Moon, Type, UserCircle2
} from 'lucide-react';
import { apiRequest } from './api/client';
import { TRANSLATIONS } from './i18n/translations';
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

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [theme, setTheme] = useState(() => localStorage.getItem('caresync_theme') || 'light');
  const [elderlyMode, setElderlyMode] = useState(() => localStorage.getItem('caresync_elderly') === 'true');
  const [lang, setLang] = useState(() => localStorage.getItem('caresync_lang') || 'en');
  const [dashboard, setDashboard] = useState(null);
  const [members, setMembers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [toast, setToast] = useState('');

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('caresync_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-elderly', String(elderlyMode));
    localStorage.setItem('caresync_elderly', String(elderlyMode));
  }, [elderlyMode]);

  useEffect(() => {
    localStorage.setItem('caresync_lang', lang);
  }, [lang]);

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
      label: 'Intelligence & Governance',
      items: [
        { id: 'activity', label: t.nav.activity, icon: Activity },
        { id: 'assistant', label: t.nav.assistant, icon: Sparkles },
        { id: 'reports', label: t.nav.reports, icon: FileBarChart2 },
        { id: 'privacy', label: t.nav.privacy, icon: Lock },
      ],
    },
  ];

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="header-inner">
          <div className="brand-group" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('dashboard')}>
            <div className="brand-mark">CS</div>
            <div>
              <div className="brand-title">
                {t.appName}
                <span className="ps-badge">PS ID: R3</span>
              </div>
              <div className="brand-sub">{t.tagline}</div>
            </div>
          </div>

          <div className="header-controls">
            <select
              className="lang-select"
              aria-label="Select Language"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
            >
              <option value="en">English</option>
              <option value="hi">हिंदी (Hindi)</option>
              <option value="mr">मराठी (Marathi)</option>
            </select>

            <button
              className={`pill-btn ${elderlyMode ? 'active' : ''}`}
              onClick={() => setElderlyMode((v) => !v)}
              title="Toggle Large-Text Elderly Mode"
            >
              <Type size={15} /> {t.elderlyMode}
            </button>

            <button
              className="pill-btn"
              onClick={() => setTheme((v) => (v === 'light' ? 'dark' : 'light'))}
              title="Toggle Light / Dark Mode"
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
              {theme === 'light' ? t.darkMode : t.lightMode}
            </button>

            <button className="pill-btn" onClick={() => setShowAuthModal(true)}>
              <UserCircle2 size={16} />
              {currentUser ? `${currentUser.name.split(' ')[0]} (${currentUser.role.split(' ')[0]})` : t.switchUser}
            </button>

            <button className="pill-btn sos-btn" onClick={() => setActiveTab('emergency')}>
              <ShieldAlert size={16} /> {t.sos}
            </button>
          </div>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          {navGroups.map((group) => (
            <React.Fragment key={group.label}>
              <div className="nav-section-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                    onClick={() => setActiveTab(item.id)}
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

        <main className="main-content" key={activeTab}>
          {activeTab === 'dashboard' && (
            <DashboardTab
              dashboard={dashboard}
              t={t}
              lang={lang}
              onNavigate={setActiveTab}
              onOpenSOS={() => setActiveTab('emergency')}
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
          onAuthSuccess={(user) => {
            setCurrentUser(user);
            refreshCore();
          }}
          notify={notify}
        />
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
