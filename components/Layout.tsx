
import React, { useState } from 'react';
import { 
  Globe, 
  User, 
  Users, 
  Monitor, 
  Database, 
  Shield, 
  Settings,
  ChevronDown,
  ChevronRight,
  Menu,
  X
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  currentView: string;
  onNavigate: (view: any) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, currentView, onNavigate }) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const menuItems = [
    { id: 'sites', label: 'Sites', icon: Globe },
    { id: 'actors', label: 'Actors', icon: User },
    { id: 'groups', label: 'Groups', icon: Users },
    { id: 'clients', label: 'Clients', icon: Monitor },
    { id: 'resources', label: 'Resources', icon: Database },
    { id: 'policies', label: 'Policies', icon: Shield },
  ];

  const settingsSubItems = [
    { id: 'settings-account', label: 'Account' },
    { id: 'settings-authentication', label: 'Authentication' },
    { id: 'settings-directory-sync', label: 'Directory Sync' },
    { id: 'settings-dns', label: 'DNS' },
    { id: 'settings-api-clients', label: 'API Clients' },
  ];

  const getBreadcrumbLabel = () => {
    switch(currentView) {
      case 'settings-authentication': return 'Authentication Settings';
      case 'settings-account': return 'Account Settings';
      case 'settings-api-clients': return 'API Clients > Beta';
      case 'settings-directory-sync': return 'Directory Sync Settings';
      case 'settings-dns': return 'DNS Settings';
      default:
        if (currentView.startsWith('settings-')) {
          const part = currentView.replace('settings-', '').replace('-', ' ');
          return part.charAt(0).toUpperCase() + part.slice(1) + ' Settings';
        }
        return currentView.charAt(0).toUpperCase() + currentView.slice(1);
    }
  };

  const SidebarContent = () => (
    <nav className="space-y-0.5 px-2">
      {menuItems.map((item) => (
        <button
          key={item.id}
          onClick={() => {
            onNavigate(item.id);
            setIsMobileMenuOpen(false);
          }}
          className={`w-full flex items-center px-4 py-2.5 rounded transition-all text-[15px] ${
            currentView === item.id 
            ? 'bg-gray-100 text-gray-900 font-medium border-l-4 border-gray-400 lg:-ml-2 lg:pl-6 pl-4' 
            : 'text-gray-600 hover:bg-gray-200 hover:text-gray-900'
          }`}
        >
          <item.icon size={18} className="mr-3 shrink-0 stroke-[2px]" />
          <span className="flex-1 text-left truncate">{item.label}</span>
        </button>
      ))}

      <div className="pt-0.5">
        <button
          onClick={() => setIsSettingsOpen(!isSettingsOpen)}
          className={`w-full flex items-center px-4 py-2.5 rounded transition-all text-[15px] ${
            currentView.startsWith('settings') 
            ? 'text-gray-900 font-medium' 
            : 'text-gray-600 hover:bg-gray-200 hover:text-gray-900'
          }`}
        >
          <Settings size={18} className="mr-3 shrink-0 stroke-[2px]" />
          <span className="flex-1 text-left">Settings</span>
          <ChevronDown 
            size={16} 
            className={`text-gray-400 transition-transform duration-200 ${isSettingsOpen ? '' : '-rotate-90'}`} 
          />
        </button>

        {isSettingsOpen && (
          <div className="mt-0.5 space-y-0.5">
            {settingsSubItems.map((subItem) => (
              <button
                key={subItem.id}
                onClick={() => {
                  onNavigate(subItem.id);
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center pl-11 pr-4 py-2.5 rounded transition-all text-[15px] ${
                  currentView === subItem.id 
                  ? 'bg-gray-100 text-gray-900 font-medium' 
                  : 'text-gray-600 hover:bg-gray-200 hover:text-gray-900'
                }`}
              >
                <span className="flex-1 text-left truncate">{subItem.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </nav>
  );

  return (
    <div className="flex flex-col h-screen bg-[#fcfcfc] text-[#4a4a4a] font-sans">
      {/* Top Navigation Bar */}
      <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-6 shrink-0 z-30">
        <div className="flex items-center space-x-3">
          <button 
            className="lg:hidden p-1.5 text-gray-500 hover:bg-gray-100 rounded"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          <div 
            className="text-[#a13d2d] flex items-center font-bold text-xl italic tracking-tighter cursor-pointer select-none" 
            onClick={() => onNavigate('actors')}
          >
            <span className="mr-1">🔥</span>
            <span>EHAzone</span>
          </div>
        </div>
        <div className="flex items-center space-x-3 md:space-x-6 text-sm text-gray-500 font-medium">
          <a href="#" className="hidden sm:block hover:text-gray-900 transition">Docs</a>
          <a href="#" className="hidden sm:block hover:text-gray-900 transition">Status</a>
          <div className="w-8 h-8 rounded-full bg-[#7c3aed] flex items-center justify-center text-white overflow-hidden border border-gray-100 shadow-sm">
            <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=EHA" alt="Avatar" />
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden relative">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-60 bg-[#f9f9f9] border-r border-gray-200 flex-col py-4 overflow-y-auto">
          <SidebarContent />
        </aside>

        {/* Mobile Sidebar Overlay */}
        {isMobileMenuOpen && (
          <>
            <div 
              className="lg:hidden fixed inset-0 bg-black/30 z-20" 
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <aside className="lg:hidden fixed inset-y-14 left-0 w-64 bg-[#f9f9f9] border-r border-gray-200 flex flex-col py-4 overflow-y-auto z-30 animate-in slide-in-from-left">
              <SidebarContent />
            </aside>
          </>
        )}

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto relative w-full">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-8">
            {/* Breadcrumbs */}
            <nav className="flex items-center text-[13px] text-gray-500 mb-6 space-x-2 overflow-x-auto whitespace-nowrap scrollbar-hide">
              <span 
                className="hover:text-gray-900 cursor-pointer flex items-center shrink-0"
                onClick={() => onNavigate('actors')}
              >
                <ChevronRight size={14} className="rotate-180 mr-1" /> Home
              </span>
              <span className="text-gray-400 font-normal shrink-0">/</span>
              <span className="text-gray-800 font-medium truncate">
                {getBreadcrumbLabel()}
              </span>
            </nav>

            <div className="w-full">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
