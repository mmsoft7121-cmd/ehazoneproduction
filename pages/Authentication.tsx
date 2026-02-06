
import React, { useState } from 'react';
import { Plus, HelpCircle, Mail, MoreHorizontal, Calendar, Smartphone, Clock, Link as LinkIcon, X } from 'lucide-react';

interface AuthProvider {
  id: string;
  name: string;
  type: 'email' | 'google' | 'oidc';
  portalSession: string;
  clientSession: string;
  lastUpdated: string;
  isDefault?: boolean;
}

const initialProviders: AuthProvider[] = [
  {
    id: '9a50113b-90e1-4950-ace5-7725bdb5f3f6',
    name: 'Email OTP',
    type: 'email',
    portalSession: '8h',
    clientSession: '7d',
    lastUpdated: 'Last month'
  },
  {
    id: 'cc3cedc4-62a4-4edd-b936-51588ab5bd48',
    name: 'Google',
    type: 'google',
    portalSession: '8h',
    clientSession: '7d',
    lastUpdated: 'Last week',
    isDefault: true
  }
];

export const AuthenticationPage: React.FC = () => {
  const [providers, setProviders] = useState<AuthProvider[]>(initialProviders);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newProvider, setNewProvider] = useState({ name: '', type: 'oidc' });

  const handleAddProvider = (e: React.FormEvent) => {
    e.preventDefault();
    const provider: AuthProvider = {
      id: Math.random().toString(36).substr(2, 9),
      name: newProvider.name,
      type: newProvider.type as 'oidc' | 'google',
      portalSession: '8h',
      clientSession: '7d',
      lastUpdated: 'Just now'
    };
    setProviders([...providers, provider]);
    setNewProvider({ name: '', type: 'oidc' });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-10 relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <h1 className="text-2xl font-semibold text-gray-900 font-sans">Authentication Providers</h1>
            <HelpCircle size={18} className="text-gray-400 cursor-pointer shrink-0" />
          </div>
          <p className="text-gray-500 text-[15px]">
            Authentication providers authenticate your users with an external source.
          </p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center space-x-2 bg-[#7c3aed] text-white px-5 py-2.5 rounded-md hover:bg-[#6d28d9] transition font-medium shadow-sm w-full sm:w-auto shrink-0"
        >
          <Plus size={18} />
          <span>Add Provider</span>
        </button>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-semibold text-lg text-gray-900">Add Authentication Provider</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleAddProvider} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. Okta OIDC"
                  value={newProvider.name}
                  onChange={(e) => setNewProvider({...newProvider, name: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  value={newProvider.type}
                  onChange={(e) => setNewProvider({...newProvider, type: e.target.value})}
                >
                  <option value="oidc">OIDC</option>
                  <option value="google">Google</option>
                  <option value="saml">SAML</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-[#7c3aed] rounded-md hover:bg-[#6d28d9]"
                >
                  Add Provider
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Default Provider Section */}
      <div className="space-y-4">
        <h2 className="text-[17px] font-semibold text-gray-800">Default Authentication Provider</h2>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative inline-block w-full sm:w-48">
            <select className="w-full bg-white border border-gray-300 rounded px-4 py-2 text-[14px] appearance-none focus:outline-none focus:ring-1 focus:ring-gray-400 cursor-pointer">
              {providers.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>
          <button className="border border-gray-200 text-gray-300 px-5 py-2 rounded text-[14px] font-medium cursor-not-allowed flex items-center justify-center bg-white w-full sm:w-auto">
            <span className="mr-2">🪪</span> Make Default
          </button>
        </div>
        <p className="text-gray-500 text-[13px] leading-relaxed">
          When selected, users signing in from the Firezone client will be taken directly to this provider for authentication.
        </p>
      </div>

      {/* All Providers Section */}
      <div className="space-y-6">
        <h2 className="text-[17px] font-semibold text-gray-800">All Authentication Providers</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {providers.map((provider) => (
            <div key={provider.id} className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden flex flex-col">
              <div className="p-4 sm:p-6 pb-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex space-x-3 sm:space-x-4 min-w-0">
                    <div className="w-10 h-10 bg-gray-50 border border-gray-100 rounded flex items-center justify-center text-gray-600 shrink-0">
                      {provider.type === 'email' ? (
                        <Mail size={22} strokeWidth={1.5} />
                      ) : provider.type === 'google' ? (
                        <svg className="w-6 h-6" viewBox="0 0 48 48">
                          <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
                          <path fill="#FF3D00" d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
                          <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
                          <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
                        </svg>
                      ) : (
                        <div className="font-bold text-lg text-gray-500">OIDC</div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <h3 className="font-semibold text-gray-900 text-[16px] truncate">{provider.name}</h3>
                        {provider.isDefault && (
                          <span className="bg-[#fff4e6] text-[#e67700] text-[10px] font-bold px-1.5 py-0.5 rounded tracking-wide border border-[#ffe8cc] shrink-0">DEFAULT</span>
                        )}
                      </div>
                      <p className="text-gray-400 text-[12px] font-mono mt-0.5 truncate max-w-full">ID: {provider.id}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
                    <div className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" defaultChecked />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#3b5bdb]"></div>
                    </div>
                    <button className="text-gray-400 hover:text-gray-600">
                      <MoreHorizontal size={20} />
                    </button>
                  </div>
                </div>

                <div className="mt-8 space-y-3.5 pl-0 sm:pl-14">
                  <div className="flex items-center text-[13px] text-gray-600">
                    <span className="w-6 shrink-0 flex justify-center mr-1 text-gray-400">🪪</span>
                    <span className="text-gray-700 truncate">{provider.type}</span>
                  </div>
                  <div className="flex items-center text-[13px] text-gray-600">
                    <Calendar size={16} className="w-6 shrink-0 mr-1 text-gray-400" />
                    <span className="text-gray-700">Portal: {provider.portalSession} <span className="text-gray-400">(default)</span></span>
                  </div>
                  <div className="flex items-center text-[13px] text-gray-600">
                    <Smartphone size={16} className="w-6 shrink-0 mr-1 text-gray-400" />
                    <span className="text-gray-700">Clients: {provider.clientSession} <span className="text-gray-400">(default)</span></span>
                  </div>
                  <div className="flex items-center text-[13px] text-gray-600">
                    <Clock size={16} className="w-6 shrink-0 mr-1 text-gray-400" />
                    <span className="text-gray-700">updated <span className="border-b border-dotted border-gray-400 cursor-help whitespace-nowrap">{provider.lastUpdated}</span></span>
                  </div>
                </div>
              </div>
              
              <div className="mt-auto px-4 sm:px-6 py-4 bg-[#fcfcfc] border-t border-gray-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-gray-500 font-medium">
                <div className="flex items-center">
                  <Smartphone size={14} className="mr-2 text-gray-400 shrink-0" />
                  0 client sessions
                </div>
                <div className="flex items-center">
                  <Mail size={14} className="mr-2 text-gray-400 shrink-0" />
                  0 portal sessions
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
