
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

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
          <h1 className="text-2xl font-bold text-center mb-6 text-[#a13d2d]">EHAzone Login</h1>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setIsAuthenticated(true); }}>
            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input type="email" required className="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Password</label>
              <input type="password" required className="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border" />
            </div>
            <button type="submit" className="w-full bg-[#7c3aed] text-white py-2 rounded hover:bg-[#6d28d9] transition font-medium">Sign In</button>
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
    <Layout currentView={currentView} onNavigate={(view) => setCurrentView(view as View)}>
      {renderView()}
    </Layout>
  );
};

export default App;
