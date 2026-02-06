
import React, { useState } from 'react';
import { Search, HelpCircle, ChevronDown, Plus, User, X } from 'lucide-react';
import { Actor, UserRole } from '../types';

const initialActors: Actor[] = [
  { id: '1', name: 'Benjamen Samuel', email: 'samuel.benjamen@ehealthnigeria.org', role: UserRole.USER, status: 'active', lastUpdated: 'Last week' },
  { id: '2', name: 'general-sva', email: '-', role: UserRole.USER, status: 'active', lastUpdated: 'Last week' },
  { id: '3', name: 'eha-admin', email: 'eha.admin@ehealthnigeria.org', role: UserRole.ADMIN, status: 'active', lastUpdated: 'Last week' },
  { id: '4', name: 'Muhammad Muhammad', email: 'muhammad.muhammad@ehealthnigeria.org', role: UserRole.USER, status: 'active', lastUpdated: '1 hour ago' },
];

export const ActorsPage: React.FC = () => {
  const [actors, setActors] = useState<Actor[]>(initialActors);
  const [activeTab, setActiveTab] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newActor, setNewActor] = useState({ name: '', email: '', role: UserRole.USER });

  const handleAddActor = (e: React.FormEvent) => {
    e.preventDefault();
    const actor: Actor = {
      id: Math.random().toString(36).substr(2, 9),
      name: newActor.name,
      email: newActor.email,
      role: newActor.role,
      status: 'active',
      lastUpdated: 'Just now'
    };
    setActors([...actors, actor]);
    setNewActor({ name: '', email: '', role: UserRole.USER });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <h1 className="text-2xl font-semibold text-gray-900">Actors</h1>
            <HelpCircle size={18} className="text-gray-400 cursor-pointer" />
          </div>
          <p className="text-gray-500 text-[15px]">Actors are the people and services that can access your Resources.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center space-x-2 bg-[#7c3aed] text-white px-5 py-2.5 rounded-md hover:bg-[#6d28d9] transition font-medium shadow-sm w-full sm:w-auto shrink-0"
        >
          <Plus size={18} />
          <span>Add Actor</span>
        </button>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-semibold text-lg text-gray-900">Add New Actor</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleAddActor} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. John Doe"
                  value={newActor.name}
                  onChange={(e) => setNewActor({...newActor, name: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  placeholder="e.g. john@example.com"
                  value={newActor.email}
                  onChange={(e) => setNewActor({...newActor, email: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <select
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  value={newActor.role}
                  onChange={(e) => setNewActor({...newActor, role: e.target.value as UserRole})}
                >
                  <option value={UserRole.USER}>User</option>
                  <option value={UserRole.ADMIN}>Admin</option>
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
                  Add Actor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between border-b border-gray-100 bg-[#fcfcfc] gap-4">
          <div className="flex items-center space-x-0 border border-gray-300 rounded overflow-hidden w-fit shrink-0">
            {['All', 'Active', 'Disabled'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 sm:px-5 py-2 text-[14px] font-medium transition ${
                  activeTab === tab ? 'bg-gray-100 text-gray-900 border-x border-gray-100 first:border-l-0 last:border-r-0' : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <div className="relative border border-gray-300 rounded px-3 py-2 flex items-center space-x-2 text-[14px] cursor-pointer hover:bg-gray-50 transition min-w-[180px]">
              <span className="flex-1 truncate">For any Directory</span>
              <ChevronDown size={14} className="text-gray-400 shrink-0" />
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search by Name or Email"
                className="w-full pl-10 pr-4 py-2 text-[14px] border border-gray-300 rounded focus:ring-1 focus:ring-gray-400 focus:outline-none placeholder-gray-400"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-left min-w-[800px]">
            <thead>
              <tr className="bg-[#f9f9f9] text-[12px] font-bold text-gray-500 border-b border-gray-100">
                <th className="px-8 py-3 uppercase tracking-wider">Name</th>
                <th className="px-8 py-3 uppercase tracking-wider">Email</th>
                <th className="px-8 py-3 uppercase tracking-wider">Status</th>
                <th className="px-8 py-3 uppercase tracking-wider">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-[14px]">
              {actors.map((actor) => (
                <tr key={actor.id} className="hover:bg-[#f9f9f9] transition cursor-pointer">
                  <td className="px-8 py-4">
                    <div className="flex items-center">
                      <div className="w-8 h-8 rounded-full bg-[#f3f0ff] flex items-center justify-center mr-3 shrink-0 relative">
                        <User size={16} className="text-[#7c3aed]" />
                        <span className="absolute -top-1 -right-1 bg-gray-600 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center border border-white">
                          1
                        </span>
                      </div>
                      <span className="text-gray-700 font-medium truncate">{actor.name}</span>
                    </div>
                  </td>
                  <td className="px-8 py-4 text-gray-600 truncate max-w-[200px]">{actor.email}</td>
                  <td className="px-8 py-4">
                    <span className="bg-[#f0fdf4] text-[#166534] px-2 py-0.5 rounded text-[12px] font-semibold border border-[#dcfce7] whitespace-nowrap">
                      {actor.status.charAt(0).toUpperCase() + actor.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-8 py-4 text-gray-500 border-b-0 whitespace-nowrap">
                    <span className="border-b border-dotted border-gray-400">{actor.lastUpdated}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-8 py-4 flex items-center justify-between bg-white border-t border-gray-100">
          <span className="text-[13px] text-gray-500 font-medium whitespace-nowrap">Showing <span className="text-gray-900">{actors.length}</span> of <span className="text-gray-900">{actors.length}</span></span>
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
