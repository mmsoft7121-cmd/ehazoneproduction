
import React, { useState } from 'react';
import { Search, HelpCircle, Plus, ChevronDown, Monitor, X } from 'lucide-react';
import { Client } from '../types';

const initialClients: Client[] = [
  { id: '1', actorId: '1', actorName: 'admin@company.com', name: 'Work MacBook Pro', publicKey: 'wg01...pub', vpnIp: '100.64.0.5', createdAt: '2023-01-02' },
  { id: '2', actorId: '1', actorName: 'admin@company.com', name: 'iPhone 15 Pro', publicKey: 'wg02...pub', vpnIp: '100.64.0.6', createdAt: '2023-04-10' },
  { id: '3', actorId: '2', actorName: 'dev@company.com', name: 'Ubuntu Desktop', publicKey: 'wg03...pub', vpnIp: '100.64.0.10', createdAt: '2023-05-16' },
];

export const ClientsPage: React.FC = () => {
  const [clients, setClients] = useState<Client[]>(initialClients);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newClient, setNewClient] = useState({ name: '', actorName: '' });

  const handleAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    const client: Client = {
      id: Math.random().toString(36).substr(2, 9),
      actorId: Math.random().toString(36).substr(2, 9), // In a real app, this would be selected
      actorName: newClient.actorName,
      name: newClient.name,
      publicKey: `wg${Math.floor(Math.random() * 99)}...pub`,
      vpnIp: `100.64.0.${Math.floor(Math.random() * 255)}`,
      createdAt: new Date().toISOString()
    };
    setClients([...clients, client]);
    setNewClient({ name: '', actorName: '' });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <h1 className="text-2xl font-semibold text-gray-900">Clients</h1>
            <HelpCircle size={18} className="text-gray-400 cursor-pointer" />
          </div>
          <p className="text-gray-500 text-[15px]">Clients are the devices that connect to your Resources.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center space-x-2 bg-[#7c3aed] text-white px-5 py-2.5 rounded-md hover:bg-[#6d28d9] transition font-medium shadow-sm w-full sm:w-auto shrink-0"
        >
          <Plus size={18} />
          <span>Add Client</span>
        </button>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-semibold text-lg text-gray-900">Add New Client</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleAddClient} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Device Name</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. Work Laptop"
                  value={newClient.name}
                  onChange={(e) => setNewClient({...newClient, name: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Actor (Email)</label>
                <input
                  type="email"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. user@company.com"
                  value={newClient.actorName}
                  onChange={(e) => setNewClient({...newClient, actorName: e.target.value})}
                />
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
                  Add Client
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-end border-b border-gray-100 bg-[#fcfcfc] gap-4">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search by Name or IP"
              className="w-full pl-10 pr-4 py-2 text-[14px] border border-gray-300 rounded focus:ring-1 focus:ring-gray-400 focus:outline-none placeholder-gray-400"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-[#f9f9f9] text-[12px] font-bold text-gray-500 border-b border-gray-100 uppercase tracking-wider">
                <th className="px-8 py-3">Name</th>
                <th className="px-8 py-3">Actor</th>
                <th className="px-8 py-3">VPN IP</th>
                <th className="px-8 py-3">Created At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-[14px]">
              {clients.map((client) => (
                <tr key={client.id} className="hover:bg-[#f9f9f9] transition cursor-pointer">
                  <td className="px-8 py-5">
                    <div className="flex items-center">
                      <Monitor size={16} className="text-gray-400 mr-3" />
                      <span className="text-[#3b5bdb] font-medium hover:underline">{client.name}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <span className="text-[#3b5bdb] hover:underline">{client.actorName}</span>
                  </td>
                  <td className="px-8 py-5 font-mono text-gray-600">
                    {client.vpnIp}
                  </td>
                  <td className="px-8 py-5 text-gray-500">
                    {new Date(client.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-8 py-4 flex items-center justify-between bg-white border-t border-gray-100">
          <span className="text-[13px] text-gray-500 font-medium">Showing <span className="text-gray-900">{clients.length}</span> of <span className="text-gray-900">{clients.length}</span></span>
          <div className="flex items-center space-x-2">
            <button className="p-1 border border-gray-200 rounded text-gray-400 hover:bg-gray-50 disabled:opacity-50" disabled>
              <ChevronDown size={20} className="rotate-90" />
            </button>
            <button className="p-1 border border-gray-200 rounded text-gray-400 hover:bg-gray-50 disabled:opacity-50" disabled>
              <ChevronDown size={20} className="-rotate-90" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
