
import React, { useState } from 'react';
import { Search, HelpCircle, Plus, ChevronDown, MapPin, X } from 'lucide-react';
import { Site } from '../types';

const initialSites: Site[] = [
  { id: '1', name: 'Kano-HQ', description: 'Primary headquarters network in Kano', gatewayCount: 2, resourceCount: 15 },
  { id: '2', name: 'Maitama-Office', description: 'Abuja regional branch office', gatewayCount: 1, resourceCount: 12 },
  { id: '3', name: 'AWS-Production', description: 'Main production cloud VPC', gatewayCount: 3, resourceCount: 45 },
];

export const SitesPage: React.FC = () => {
  const [sites, setSites] = useState<Site[]>(initialSites);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newSite, setNewSite] = useState({ name: '', description: '' });

  const handleAddSite = (e: React.FormEvent) => {
    e.preventDefault();
    const site: Site = {
      id: Math.random().toString(36).substr(2, 9),
      name: newSite.name,
      description: newSite.description,
      gatewayCount: 0,
      resourceCount: 0
    };
    setSites([...sites, site]);
    setNewSite({ name: '', description: '' });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <h1 className="text-2xl font-semibold text-gray-900">Sites</h1>
            <HelpCircle size={18} className="text-gray-400 cursor-pointer" />
          </div>
          <p className="text-gray-500 text-[15px]">Sites represent network locations where Resources and Gateways are deployed.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center space-x-2 bg-[#7c3aed] text-white px-5 py-2.5 rounded-md hover:bg-[#6d28d9] transition font-medium shadow-sm w-full sm:w-auto shrink-0"
        >
          <Plus size={18} />
          <span>Add Site</span>
        </button>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-semibold text-lg text-gray-900">Add New Site</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleAddSite} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. Kano-HQ"
                  value={newSite.name}
                  onChange={(e) => setNewSite({...newSite, name: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. Primary headquarters network"
                  rows={3}
                  value={newSite.description}
                  onChange={(e) => setNewSite({...newSite, description: e.target.value})}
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
                  Add Site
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
              placeholder="Search by Name"
              className="w-full pl-10 pr-4 py-2 text-[14px] border border-gray-300 rounded focus:ring-1 focus:ring-gray-400 focus:outline-none placeholder-gray-400"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-left min-w-[600px]">
            <thead>
              <tr className="bg-[#f9f9f9] text-[12px] font-bold text-gray-500 border-b border-gray-100 uppercase tracking-wider">
                <th className="px-8 py-3">Name</th>
                <th className="px-8 py-3">Description</th>
                <th className="px-8 py-3">Gateways</th>
                <th className="px-8 py-3">Resources</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-[14px]">
              {sites.map((site) => (
                <tr key={site.id} className="hover:bg-[#f9f9f9] transition cursor-pointer">
                  <td className="px-8 py-5">
                    <div className="flex items-center">
                      <MapPin size={16} className="text-gray-400 mr-3 shrink-0" />
                      <span className="text-[#3b5bdb] font-medium hover:underline truncate">{site.name}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5 text-gray-600">
                    <p className="line-clamp-1">{site.description}</p>
                  </td>
                  <td className="px-8 py-5 text-gray-600 font-medium">
                    {site.gatewayCount}
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap">
                    <span className="text-[#3b5bdb] hover:underline">
                      {site.resourceCount} resources
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-8 py-4 flex items-center justify-between bg-white border-t border-gray-100">
          <span className="text-[13px] text-gray-500 font-medium whitespace-nowrap">Showing <span className="text-gray-900">{sites.length}</span> of <span className="text-gray-900">{sites.length}</span></span>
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
