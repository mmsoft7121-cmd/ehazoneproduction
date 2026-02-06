
import React, { useState } from 'react';
import { Search, HelpCircle, Plus, ChevronDown, Users, X } from 'lucide-react';
import { Group } from '../types';

const initialGroups: Group[] = [
  { id: '1', name: 'Systems and Network Team', description: 'Core infrastructure team', actorCount: 5 },
  { id: '2', name: 'General-Group', description: 'Default access group for all staff', actorCount: 450 },
  { id: '3', name: 'Kano-Admin', description: 'Local site administrators for Kano', actorCount: 3 },
];

export const GroupsPage: React.FC = () => {
  const [groups, setGroups] = useState<Group[]>(initialGroups);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newGroup, setNewGroup] = useState({ name: '', description: '' });

  const handleAddGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const group: Group = {
      id: Math.random().toString(36).substr(2, 9),
      name: newGroup.name,
      description: newGroup.description,
      actorCount: 0
    };
    setGroups([...groups, group]);
    setNewGroup({ name: '', description: '' });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <h1 className="text-2xl font-semibold text-gray-900">Groups</h1>
            <HelpCircle size={18} className="text-gray-400 cursor-pointer" />
          </div>
          <p className="text-gray-500 text-[15px]">Groups allow you to manage access policies for multiple Actors at once.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center space-x-2 bg-[#7c3aed] text-white px-5 py-2.5 rounded-md hover:bg-[#6d28d9] transition font-medium shadow-sm w-full sm:w-auto shrink-0"
        >
          <Plus size={18} />
          <span>Add Group</span>
        </button>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-semibold text-lg text-gray-900">Add New Group</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleAddGroup} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. Engineering"
                  value={newGroup.name}
                  onChange={(e) => setNewGroup({...newGroup, name: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. Access for engineering team"
                  rows={3}
                  value={newGroup.description}
                  onChange={(e) => setNewGroup({...newGroup, description: e.target.value})}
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
                  Add Group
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

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-[#f9f9f9] text-[12px] font-bold text-gray-500 border-b border-gray-100 uppercase tracking-wider">
                <th className="px-8 py-3">Name</th>
                <th className="px-8 py-3">Description</th>
                <th className="px-8 py-3">Actors</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-[14px]">
              {groups.map((group) => (
                <tr key={group.id} className="hover:bg-[#f9f9f9] transition cursor-pointer">
                  <td className="px-8 py-5">
                    <div className="flex items-center">
                      <div className="w-5 h-5 mr-3 flex items-center justify-center">
                        <svg className="w-4 h-4 text-[#a13d2d]" viewBox="0 0 24 24" fill="currentColor">
                           <path d="M12 2L2 19.78h20L12 2zm0 3.77l6.85 12.01H5.15L12 5.77z"/>
                        </svg>
                      </div>
                      <span className="text-[#3b5bdb] font-medium hover:underline">{group.name}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5 text-gray-600">
                    {group.description}
                  </td>
                  <td className="px-8 py-5">
                    <span className="text-[#3b5bdb] hover:underline">
                      {group.actorCount} actors
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-8 py-4 flex items-center justify-between bg-white border-t border-gray-100">
          <span className="text-[13px] text-gray-500 font-medium">Showing <span className="text-gray-900">{groups.length}</span> of <span className="text-gray-900">{groups.length}</span></span>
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
