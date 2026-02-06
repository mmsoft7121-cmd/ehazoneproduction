
import React, { useState } from 'react';
import { Server, Activity, Shield, MoreVertical, Plus, X } from 'lucide-react';
import { Gateway } from '../types';

const initialGateways: Gateway[] = [
  { id: '1', siteId: '1', name: 'hq-primary-gw', publicIp: '1.2.3.4', listenPort: 51820, publicKey: 'abc...123', status: 'online' },
  { id: '2', siteId: '2', name: 'aws-us-east-gw', publicIp: '54.12.33.4', listenPort: 51820, publicKey: 'xyz...789', status: 'online' },
  { id: '3', siteId: '3', name: 'lon-gw-01', publicIp: '88.1.4.5', listenPort: 51820, publicKey: 'mno...456', status: 'offline' },
];

export const GatewaysPage: React.FC = () => {
  const [gateways, setGateways] = useState<Gateway[]>(initialGateways);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newGateway, setNewGateway] = useState({ name: '', listenPort: 51820 });

  const handleAddGateway = (e: React.FormEvent) => {
    e.preventDefault();
    const gateway: Gateway = {
      id: Math.random().toString(36).substr(2, 9),
      siteId: Math.random().toString(36).substr(2, 9), // In real app, select site
      name: newGateway.name,
      publicIp: `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
      listenPort: newGateway.listenPort,
      publicKey: `pub${Math.random().toString(36).substr(2, 9)}...key`,
      status: 'offline' // New gateways start offline usually
    };
    setGateways([...gateways, gateway]);
    setNewGateway({ name: '', listenPort: 51820 });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 relative">
      <div className="flex justify-end">
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center space-x-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition shadow-sm"
        >
          <Plus size={18} />
          <span>Provision Gateway</span>
        </button>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-semibold text-lg text-gray-900">Provision Gateway</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleAddGateway} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. lon-gw-02"
                  value={newGateway.name}
                  onChange={(e) => setNewGateway({...newGateway, name: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Listen Port</label>
                <input
                  type="number"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. 51820"
                  value={newGateway.listenPort}
                  onChange={(e) => setNewGateway({...newGateway, listenPort: parseInt(e.target.value)})}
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
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
                >
                  Provision Gateway
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {gateways.map((gw) => (
          <div key={gw.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gray-50 rounded-lg text-gray-600">
                  <Server size={20} />
                </div>
                <h3 className="font-bold">{gw.name}</h3>
              </div>
              <div className="flex items-center space-x-2">
                <span className={`h-2.5 w-2.5 rounded-full ${gw.status === 'online' ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`}></span>
                <span className="text-xs font-medium uppercase text-gray-400 tracking-wider">{gw.status}</span>
              </div>
            </div>
            
            <div className="p-5 space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Public IP</span>
                <span className="font-mono bg-gray-100 px-2 py-0.5 rounded text-xs">{gw.publicIp}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Listen Port</span>
                <span className="font-medium">{gw.listenPort}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Public Key</span>
                <span className="text-xs truncate max-w-[150px] font-mono">{gw.publicKey}</span>
              </div>
            </div>

            <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 flex justify-between items-center">
              <div className="flex items-center text-xs text-gray-500">
                <Activity size={14} className="mr-1" />
                <span>Last heartbeat: 2m ago</span>
              </div>
              <button className="text-indigo-600 hover:text-indigo-800 text-xs font-bold uppercase tracking-widest">
                Configure
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
