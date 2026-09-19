import React, { useState } from 'react';
import {
  Settings as SettingsIcon,
  Sun,
  Moon,
  Globe,
  Bell,
  Shield,
  Smartphone,
  CheckCircle2,
  LogOut,
  Laptop,
  Lock,
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

export const Settings: React.FC = () => {
  const { theme, setTheme } = useTheme();

  // Settings states
  const [language, setLanguage] = useState('English (US)');
  const [timezone, setTimezone] = useState('UTC-5 (Eastern Time)');
  const [dateFormat, setDateFormat] = useState('YYYY-MM-DD');

  // Notification states
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [inAppNotifs, setInAppNotifs] = useState(true);

  const [savedMsg, setSavedMsg] = useState(false);
  const [logoutAllMsg, setLogoutAllMsg] = useState(false);

  const handleSave = () => {
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 3000);
  };

  const handleLogoutAllDevices = () => {
    setLogoutAllMsg(true);
    setTimeout(() => setLogoutAllMsg(false), 3000);
  };

  const activeSessions = [
    { id: 'sess-1', device: 'Chrome on Windows 11', ip: '192.168.1.105', current: true, lastActive: 'Now' },
    { id: 'sess-2', device: 'Safari on macOS Sonoma', ip: '172.16.0.42', current: false, lastActive: '2 hours ago' },
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100 dark:text-slate-100 light:text-slate-900 flex items-center gap-2">
            <SettingsIcon className="w-6 h-6 dark:text-emerald-400 light:text-purple-500" />
            Platform Settings
          </h1>
          <p className="text-xs text-slate-400 dark:text-slate-400 light:text-slate-500 mt-1">
            Customize appearance theme, notification channels, security sessions, and global preferences.
          </p>
        </div>

        {savedMsg && (
          <div className="px-3 py-1.5 bg-emerald-500/15 text-emerald-400 text-xs font-bold rounded-xl flex items-center gap-1.5 animate-bounce">
            <CheckCircle2 className="w-4 h-4" />
            Settings Saved!
          </div>
        )}
      </div>

      <div className="space-y-6">
        
        {/* Appearance Theme Switcher */}
        <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-6 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-100 dark:text-slate-100 light:text-slate-900 flex items-center gap-2">
            <Sun className="w-4 h-4 text-purple-500" />
            Appearance & Theme
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div
              onClick={() => setTheme('dark')}
              className={`p-4 rounded-2xl border-2 transition cursor-pointer flex items-center gap-3 ${
                theme === 'dark'
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : 'border-slate-800 bg-slate-800/40'
              }`}
            >
              <div className="p-3 rounded-xl bg-slate-950 text-emerald-400">
                <Moon className="w-6 h-6" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-100">Dark Theme</div>
                <div className="text-xs text-slate-400">Original Emerald dark UI design</div>
              </div>
            </div>

            <div
              onClick={() => setTheme('light')}
              className={`p-4 rounded-2xl border-2 transition cursor-pointer flex items-center gap-3 ${
                theme === 'light'
                  ? 'border-purple-600 bg-purple-100/60'
                  : 'border-slate-800 dark:border-slate-800 light:border-purple-100 bg-purple-50/50'
              }`}
            >
              <div className="p-3 rounded-xl bg-purple-600 text-white">
                <Sun className="w-6 h-6" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 light:text-slate-900">Light Theme</div>
                <div className="text-xs text-purple-700 font-medium">Purple & indigo SaaS palette</div>
              </div>
            </div>
          </div>
        </div>

        {/* Global Preferences */}
        <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-6 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-100 dark:text-slate-100 light:text-slate-900 flex items-center gap-2">
            <Globe className="w-4 h-4 text-purple-500" />
            Regional Preferences
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Language</label>
              <select
                value={language}
                onChange={(e) => { setLanguage(e.target.value); handleSave(); }}
                className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500 cursor-pointer"
              >
                <option>English (US)</option>
                <option>English (UK)</option>
                <option>Spanish</option>
                <option>French</option>
                <option>German</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Time Zone</label>
              <select
                value={timezone}
                onChange={(e) => { setTimezone(e.target.value); handleSave(); }}
                className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500 cursor-pointer"
              >
                <option>UTC-5 (Eastern Time)</option>
                <option>UTC-8 (Pacific Time)</option>
                <option>UTC+0 (London, GMT)</option>
                <option>UTC+1 (Central European Time)</option>
                <option>UTC+5:30 (India Standard Time)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Date Format</label>
              <select
                value={dateFormat}
                onChange={(e) => { setDateFormat(e.target.value); handleSave(); }}
                className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500 cursor-pointer"
              >
                <option>YYYY-MM-DD</option>
                <option>MM/DD/YYYY</option>
                <option>DD/MM/YYYY</option>
              </select>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-6 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-100 dark:text-slate-100 light:text-slate-900 flex items-center gap-2">
            <Bell className="w-4 h-4 text-purple-500" />
            Notification Preferences
          </h3>

          <div className="space-y-3 text-xs">
            <label className="flex items-center justify-between p-3 bg-slate-800/40 dark:bg-slate-800/40 light:bg-purple-50 rounded-xl cursor-pointer">
              <span className="text-slate-300 dark:text-slate-300 light:text-slate-700 font-medium">In-app notifications</span>
              <input
                type="checkbox"
                checked={inAppNotifs}
                onChange={(e) => { setInAppNotifs(e.target.checked); handleSave(); }}
                className="w-4 h-4 accent-purple-600 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between p-3 bg-slate-800/40 dark:bg-slate-800/40 light:bg-purple-50 rounded-xl cursor-pointer">
              <span className="text-slate-300 dark:text-slate-300 light:text-slate-700 font-medium">Email digest for deadlines</span>
              <input
                type="checkbox"
                checked={emailNotifs}
                onChange={(e) => { setEmailNotifs(e.target.checked); handleSave(); }}
                className="w-4 h-4 accent-purple-600 cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Security & Sessions */}
        <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-6 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-100 dark:text-slate-100 light:text-slate-900 flex items-center gap-2">
            <Lock className="w-4 h-4 text-purple-500" />
            Security & Active Sessions
          </h3>

          {logoutAllMsg && (
            <div className="p-3 bg-rose-500/15 text-rose-400 text-xs font-bold rounded-xl">
              All other active sessions have been invalidated.
            </div>
          )}

          <div className="space-y-2 text-xs">
            {activeSessions.map((sess) => (
              <div key={sess.id} className="flex items-center justify-between p-3 bg-slate-800/40 dark:bg-slate-800/40 light:bg-purple-50 rounded-xl">
                <div className="flex items-center gap-2.5">
                  <Laptop className="w-4 h-4 text-purple-500" />
                  <div>
                    <div className="font-semibold text-slate-200 dark:text-slate-200 light:text-slate-800">{sess.device}</div>
                    <div className="text-[10px] text-slate-400">IP: {sess.ip} • {sess.lastActive}</div>
                  </div>
                </div>
                {sess.current && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    Current Session
                  </span>
                )}
              </div>
            ))}
          </div>

          <button
            onClick={handleLogoutAllDevices}
            className="flex items-center gap-2 px-4 py-2 bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500 hover:text-white font-bold text-xs rounded-xl transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout All Devices
          </button>
        </div>

      </div>

    </div>
  );
};
