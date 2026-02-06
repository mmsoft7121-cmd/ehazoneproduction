
import React, { useState } from 'react';
import { Smartphone, Laptop, Tablet, Plus, Download, Trash2, Key, X } from 'lucide-react';
import { Client } from '../types';

// Fixed: renamed Device to Client and updated properties to match Client interface (actorId, actorName)
const initialDevices: Client[] = [
  { id: '1', actorId: '1', actorName: 'admin@company.com', name: 'Work MacBook Pro', publicKey: 'wg01...pub', vpnIp: '100.64.0.5', createdAt: '2023-01-02' },
  { id: '2', actorId: '1', actorName: 'admin@company.com', name: 'iPhone 15 Pro', publicKey: 'wg02...pub', vpnIp: '100.64.0.6', createdAt: '2023-04-10' },
  { id: '3', actorId: '2', actorName: 'dev@company.com', name: 'Ubuntu Desktop', publicKey: 'wg03...pub', vpnIp: '100.64.0.10', createdAt: '2023-05-16' },
];

export const DevicesPage: React.FC = () => {
  const [devices, setDevices] = useState<Client[]>(initialDevices);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newDevice, setNewDevice] = useState({ name: '', publicKey: '' });

  const handleRegisterDevice = (e: React.FormEvent) => {
    e.preventDefault();
    const device: Client = {
      id: Math.random().toString(36).substr(2, 9),
      actorId: '1', // Default to admin
      actorName: 'admin@company.com',
      name: newDevice.name,
      publicKey: newDevice.publicKey || `pub${Math.random().toString(36).substr(2, 9)}...key`,
      vpnIp: `100.64.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setDevices([...devices, device]);
    setNewDevice({ name: '', publicKey: '' });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 relative">
      <div className="flex justify-between items-center">
        <h3 className="font-bold text-lg">Connected Devices</h3>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition flex items-center space-x-2"
        >
          <Plus size={18} />
          <span>Register Device</span>
        </button>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-semibold text-lg text-gray-900">Register New Device</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleRegisterDevice} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Device Name</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. Home PC"
                  value={newDevice.name}
                  onChange={(e) => setNewDevice({...newDevice, name: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Public Key (Optional)</label>
                <input
                  type="text"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="Leave empty to generate"
                  value={newDevice.publicKey}
                  onChange={(e) => setNewDevice({...newDevice, publicKey: e.target.value})}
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
                  Register Device
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {devices.map((device) => (
          <div key={device.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 group">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-gray-50 text-gray-600 rounded-lg">
                {device.name.toLowerCase().includes('mac') || device.name.toLowerCase().includes('desktop') || device.name.toLowerCase().includes('pc') ? (
                  <Laptop size={24} />
                ) : (
                  <Smartphone size={24} />
                )}
              </div>
              <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition">
                <button title="Download Config" className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition">
                  <Download size={18} />
                </button>
                <button title="Delete Device" className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>

            <h4 className="font-bold text-lg mb-1">{device.name}</h4>
            {/* Fixed: changed device.userName to device.actorName */}
            <p className="text-sm text-gray-500 mb-4">{device.actorName}</p>

            <div className="space-y-3 pt-4 border-t border-gray-50">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-400 uppercase tracking-widest font-semibold">VPN IP</span>
                <span className="font-mono text-indigo-600 font-bold">{device.vpnIp}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-400 uppercase tracking-widest font-semibold">Public Key</span>
                <span className="font-mono text-gray-600">{device.publicKey}</span>
              </div>
            </div>
            
            <div className="mt-6">
              <button className="w-full py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 text-sm font-semibold rounded-lg transition flex items-center justify-center space-x-2">
                <Key size={14} />
                <span>Rotate Keys</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
