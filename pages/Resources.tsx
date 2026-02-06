
import React, { useState } from 'react';
import { Search, HelpCircle, Plus, ChevronDown, X } from 'lucide-react';

interface ResourceItem {
  id: string;
  name: string;
  address: string;
  site: string;
  policiesCount: number;
}

const initialResources: ResourceItem[] = [
  { id: '1', name: '*.ehealthafrica.local', address: '*.ehealthafrica.local', site: 'Kano-HQ', policiesCount: 1 },
  { id: '2', name: '*.ehealthafrica.local', address: '*.ehealthafrica.local', site: 'Maitama-Office', policiesCount: 1 },
  { id: '3', name: 'Kano-HQ IP Network', address: '10.11.52.0/24', site: 'Kano-HQ', policiesCount: 2 },
  { id: '4', name: 'Maitama-Abuja IP Network', address: '192.168.0.0/16', site: 'Maitama-Office', policiesCount: 2 },
];

export const ResourcesPage: React.FC = () => {
  const [resources, setResources] = useState<ResourceItem[]>(initialResources);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newResource, setNewResource] = useState({ name: '', address: '', site: '' });

  const handleAddResource = (e: React.FormEvent) => {
    e.preventDefault();
    const resource: ResourceItem = {
      id: Math.random().toString(36).substr(2, 9),
      name: newResource.name,
      address: newResource.address,
      site: newResource.site || 'Default Site',
      policiesCount: 0
    };
    setResources([...resources, resource]);
    setNewResource({ name: '', address: '', site: '' });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 relative">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <h1 className="text-2xl font-semibold text-gray-900">Resources</h1>
            <HelpCircle size={18} className="text-gray-400 cursor-pointer" />
          </div>
          <p className="text-gray-500 text-[15px]">
            Resources define the subnets, hosts, and applications for which you want to manage access. You can manage Resources per Site in the <span className="text-[#3b5bdb] cursor-pointer hover:underline">Sites</span> section.
          </p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center space-x-2 bg-[#7c3aed] text-white px-5 py-2.5 rounded-md hover:bg-[#6d28d9] transition font-medium shadow-sm w-full sm:w-auto shrink-0"
        >
          <Plus size={18} />
          <span>Add Resource</span>
        </button>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-semibold text-lg text-gray-900">Add New Resource</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleAddResource} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. Internal Wiki"
                  value={newResource.name}
                  onChange={(e) => setNewResource({...newResource, name: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address (CIDR/Domain)</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. 10.0.0.0/24 or wiki.local"
                  value={newResource.address}
                  onChange={(e) => setNewResource({...newResource, address: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Site</label>
                <input
                  type="text"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. Kano-HQ"
                  value={newResource.site}
                  onChange={(e) => setNewResource({...newResource, site: e.target.value})}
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
                  Add Resource
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Table Container */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-end border-b border-gray-100 bg-[#fcfcfc] gap-4">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search by Name or Address"
              className="w-full pl-10 pr-4 py-2 text-[14px] border border-gray-300 rounded focus:ring-1 focus:ring-gray-400 focus:outline-none placeholder-gray-400"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f9f9f9] text-[12px] font-bold text-gray-500 border-b border-gray-100">
                <th className="px-8 py-3 uppercase tracking-wider">
                  <div className="flex items-center space-x-1 cursor-pointer">
                    <span>Name</span>
                    <ChevronDown size={12} className="rotate-0" />
                  </div>
                </th>
                <th className="px-8 py-3 uppercase tracking-wider">
                  <div className="flex items-center space-x-1 cursor-pointer">
                    <span>Address</span>
                    <ChevronDown size={12} className="rotate-0" />
                  </div>
                </th>
                <th className="px-8 py-3 uppercase tracking-wider">Site</th>
                <th className="px-8 py-3 uppercase tracking-wider">Policies</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-[14px]">
              {resources.map((res) => (
                <tr key={res.id} className="hover:bg-[#f9f9f9] transition cursor-pointer">
                  <td className="px-8 py-5">
                    <span className="text-[#3b5bdb] font-medium hover:underline">{res.name}</span>
                  </td>
                  <td className="px-8 py-5 font-mono text-gray-600 text-[13px]">
                    {res.address}
                  </td>
                  <td className="px-8 py-5">
                    <span className="bg-[#e7f0fd] text-[#3b5bdb] px-2.5 py-1 rounded text-[12px] font-medium">
                      {res.site}
                    </span>
                  </td>
                  <td className="px-8 py-5">
                    <span className="text-[#3b5bdb] hover:underline">
                      {res.policiesCount} {res.policiesCount === 1 ? 'policy' : 'policies'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer / Pagination */}
        <div className="px-8 py-4 flex items-center justify-between bg-white border-t border-gray-100">
          <span className="text-[13px] text-gray-500 font-medium">
            Showing <span className="text-gray-900">{resources.length}</span> of <span className="text-gray-900">{resources.length}</span>
          </span>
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
