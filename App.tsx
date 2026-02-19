
import React, { useState } from 'react';
import { Layout } from './components/Layout';
import { SitesPage } from './pages/Sites';
import { GatewaysPage } from './pages/Gateways';
import { ActorsPage } from './pages/Actors';
import { GroupsPage } from './pages/Groups';
import { ClientsPage } from './pages/Clients';
import { ResourcesPage } from './pages/Resources';
import { PoliciesPage } from './pages/Policies';
import { AuthenticationPage } from './pages/Authentication';
import { AccountPage } from './pages/Account';
import { ApiClientsPage } from './pages/ApiClients';

type View = 
  | 'sites' 
  | 'actors' 
  | 'groups' 
  | 'clients' 
  | 'resources' 
  | 'policies' 
  | 'settings'
  | 'settings-account'
  | 'settings-authentication'
  | 'settings-directory-sync'
  | 'settings-dns'
  | 'settings-api-clients';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>('settings-api-clients');
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [email, setEmail] = useState('admin@eha.local');
  const [password, setPassword] = useState('changeme');
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:4001';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setIsSubmitting(true);

    try {
      const res = await fetch(`${apiBaseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const payload = await res.json();

      if (!res.ok || !payload?.success) {
        throw new Error(payload?.error || 'Login failed');
      }

      localStorage.setItem('ehazone_access_token', payload.data.accessToken);
      localStorage.setItem('ehazone_refresh_token', payload.data.refreshToken);
      setIsAuthenticated(true);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
          <h1 className="text-2xl font-bold text-center mb-6 text-[#a13d2d]">EHAzone Login</h1>
          <form className="space-y-4" onSubmit={handleLogin}>
            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border"
              />
            </div>
            {authError && <p className="text-sm text-red-600">{authError}</p>}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#7c3aed] text-white py-2 rounded hover:bg-[#6d28d9] transition font-medium disabled:opacity-60"
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const renderView = () => {
    switch (currentView) {
      case 'sites': return <SitesPage />;
      case 'actors': return <ActorsPage />;
      case 'groups': return <GroupsPage />;
      case 'clients': return <ClientsPage />;
      case 'resources': return <ResourcesPage />;
      case 'policies': return <PoliciesPage />;
      case 'settings-account': return <AccountPage />;
      case 'settings-authentication': return <AuthenticationPage />;
      case 'settings-directory-sync': return <div className="p-10 text-center text-gray-500">Directory Sync Settings</div>;
      case 'settings-dns': return <div className="p-10 text-center text-gray-500">DNS Settings</div>;
      case 'settings-api-clients': return <ApiClientsPage />;
      default: return <PoliciesPage />;
    }
  };

  return (
    <>
      <div className="fixed top-3 right-3 z-50">
        <button
          onClick={() => setIsAuthenticated(false)}
          className="bg-white border border-gray-200 text-gray-700 px-3 py-1.5 rounded-md text-sm shadow-sm hover:bg-gray-50"
        >
          Sign Out
        </button>
      </div>
      <Layout currentView={currentView} onNavigate={(view) => setCurrentView(view as View)}>
        {renderView()}
      </Layout>
    </>
  );
};

export default App;
