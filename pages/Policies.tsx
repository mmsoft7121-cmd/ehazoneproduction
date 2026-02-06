
import React, { useState } from 'react';
import { Search, HelpCircle, Plus, ChevronDown, X } from 'lucide-react';

interface PolicyItem {
  id: string;
  groupName: string;
  resourceName: string;
  status: 'Active' | 'Disabled';
}

const initialPolicies: PolicyItem[] = [
  { 
    id: '134b270f-8d4a-426d-9953-258e6...', 
    groupName: 'Systems and Network Team', 
    resourceName: 'Kano-HQ IP Network', 
    status: 'Active' 
  },
  { 
    id: '553c016b-3b23-4c63-8ae9-62556...', 
    groupName: 'Systems and Network Team', 
    resourceName: 'Maitama-Abuja IP Network', 
    status: 'Active' 
  },
  { 
    id: 'f6611122-d798-4ea2-a136-2307c...', 
    groupName: 'General-Group', 
    resourceName: 'Kano-HQ IP Network', 
    status: 'Active' 
  },
  { 
    id: '61176df2-74f3-4f0f-b9fc-b9b769...', 
    groupName: 'General-Group', 
    resourceName: 'Maitama-Abuja IP Network', 
    status: 'Active' 
  },
  { 
    id: '478dc987-88a8-44ad-8370-1631...', 
    groupName: 'General-Group', 
    resourceName: '*.ehealthafrica.local', 
    status: 'Active' 
  },
  { 
    id: '47fd4a86-6765-4eec-9c5d-154e7...', 
    groupName: 'General-Group', 
    resourceName: '*.ehealthafrica.local', 
    status: 'Active' 
  },
];

export const PoliciesPage: React.FC = () => {
  const [policies, setPolicies] = useState<PolicyItem[]>(initialPolicies);
  const [activeTab, setActiveTab] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newPolicy, setNewPolicy] = useState({ groupName: '', resourceName: '' });

  const handleAddPolicy = (e: React.FormEvent) => {
    e.preventDefault();
    const policy: PolicyItem = {
      id: Math.random().toString(36).substr(2, 9),
      groupName: newPolicy.groupName,
      resourceName: newPolicy.resourceName,
      status: 'Active'
    };
    setPolicies([...policies, policy]);
    setNewPolicy({ groupName: '', resourceName: '' });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <h1 className="text-2xl font-semibold text-gray-900">Policies</h1>
            <HelpCircle size={18} className="text-gray-400 cursor-pointer" />
          </div>
          <p className="text-gray-500 text-[15px]">Policies grant access to Resources.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center space-x-2 bg-[#7c3aed] text-white px-5 py-2.5 rounded-md hover:bg-[#6d28d9] transition font-medium shadow-sm w-full sm:w-auto shrink-0"
        >
          <Plus size={18} />
          <span>Add Policy</span>
        </button>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-semibold text-lg text-gray-900">Add New Policy</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleAddPolicy} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Group Name</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. Engineering"
                  value={newPolicy.groupName}
                  onChange={(e) => setNewPolicy({...newPolicy, groupName: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Resource Name</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. Internal Wiki"
                  value={newPolicy.resourceName}
                  onChange={(e) => setNewPolicy({...newPolicy, resourceName: e.target.value})}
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
                  Add Policy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between border-b border-gray-100 bg-[#fcfcfc] gap-4">
          <div className="flex items-center space-x-0 border border-gray-300 rounded overflow-hidden w-fit shrink-0">
            {['All', 'Active', 'Disabled'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-5 py-2 text-[14px] font-medium transition ${
                  activeTab === tab ? 'bg-gray-100 text-gray-900 border-x border-gray-100 first:border-l-0 last:border-r-0' : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search by Group or Resource"
              className="w-full pl-10 pr-4 py-2 text-[14px] border border-gray-300 rounded focus:ring-1 focus:ring-gray-400 focus:outline-none placeholder-gray-400"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-[#f9f9f9] text-[11px] font-bold text-gray-500 border-b border-gray-100 uppercase tracking-widest">
                <th className="px-8 py-3 w-1/4">ID</th>
                <th className="px-8 py-3 w-1/4">Group</th>
                <th className="px-8 py-3 w-1/4">Resource</th>
                <th className="px-8 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-[13px]">
              {policies.map((policy) => (
                <tr key={policy.id} className="hover:bg-[#f9f9f9] transition cursor-pointer">
                  <td className="px-8 py-5">
                    <span className="text-[#3b5bdb] font-mono">{policy.id}</span>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex items-center bg-[#f3f4f6] border border-gray-200 rounded px-2 py-1 w-fit">
                      <div className="w-4 h-4 mr-2 flex items-center justify-center">
                        <svg className="w-4 h-4 text-[#a13d2d]" viewBox="0 0 24 24" fill="currentColor">
                           <path d="M12 2L2 19.78h20L12 2zm0 3.77l6.85 12.01H5.15L12 5.77z"/>
                        </svg>
                      </div>
                      <span className="text-gray-700 font-medium">{policy.groupName}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <span className="text-[#3b5bdb] hover:underline font-medium">{policy.resourceName}</span>
                  </td>
                  <td className="px-8 py-5">
                    <span className="bg-[#f0fdf4] text-[#166534] px-2 py-0.5 rounded text-[11px] font-bold border border-[#dcfce7] uppercase tracking-wide">
                      {policy.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-8 py-4 flex items-center justify-between bg-white border-t border-gray-100">
          <span className="text-[13px] text-gray-500 font-medium">Showing <span className="text-gray-900">{policies.length}</span> of <span className="text-gray-900">{policies.length}</span></span>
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
