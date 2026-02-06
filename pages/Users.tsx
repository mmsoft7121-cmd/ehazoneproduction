
import React, { useState } from 'react';
import { Search, HelpCircle, ChevronDown, MoreVertical, Plus, User } from 'lucide-react';
import { Actor, UserRole } from '../types';

const mockActors: Actor[] = [
  { id: '1', name: 'Benjamen Samuel', email: 'samuel.benjamen@ehealthnigeria.org', role: UserRole.USER, status: 'active', lastUpdated: 'Last week' },
  { id: '2', name: 'general-sva', email: '-', role: UserRole.USER, status: 'active', lastUpdated: 'Last week' },
  { id: '3', name: 'eha-admin', email: 'eha.admin@ehealthnigeria.org', role: UserRole.ADMIN, status: 'active', lastUpdated: 'Last week' },
  { id: '4', name: 'Muhammad Muhammad', email: 'muhammad.muhammad@ehealthnigeria.org', role: UserRole.USER, status: 'active', lastUpdated: '1 hour ago' },
];

export const ActorsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <h1 className="text-2xl font-semibold text-gray-900">Actors</h1>
            <HelpCircle size={18} className="text-gray-400 cursor-pointer" />
          </div>
          <p className="text-gray-500 text-[15px]">Actors are the people and services that can access your Resources.</p>
        </div>
        <button className="flex items-center space-x-2 bg-[#7c3aed] text-white px-5 py-2.5 rounded-md hover:bg-[#6d28d9] transition font-medium shadow-sm">
          <Plus size={18} />
          <span>Add Actor</span>
        </button>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100 bg-[#fcfcfc]">
          <div className="flex items-center space-x-0 border border-gray-300 rounded overflow-hidden">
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

          <div className="flex items-center space-x-4">
            <div className="relative border border-gray-300 rounded px-3 py-2 flex items-center space-x-2 text-[14px] cursor-pointer hover:bg-gray-50 transition min-w-[180px]">
              <span className="flex-1">For any Directory</span>
              <ChevronDown size={14} className="text-gray-400" />
            </div>
            <div className="relative w-72">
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

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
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
                    <span>Email</span>
                    <ChevronDown size={12} className="rotate-0" />
                  </div>
                </th>
                <th className="px-8 py-3 uppercase tracking-wider">Status</th>
                <th className="px-8 py-3 uppercase tracking-wider">
                  <div className="flex items-center space-x-1 cursor-pointer">
                    <span>Last Updated</span>
                    <ChevronDown size={12} className="rotate-0" />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-[14px]">
              {mockActors.map((actor) => (
                <tr key={actor.id} className="hover:bg-[#f9f9f9] transition cursor-pointer">
                  <td className="px-8 py-4">
                    <div className="flex items-center">
                      {/* Fixed: User component is now imported */}
                      <div className="w-8 h-8 rounded-full bg-[#f3f0ff] flex items-center justify-center mr-3 relative">
                        <User size={16} className="text-[#7c3aed]" />
                        <span className="absolute -top-1 -right-1 bg-gray-600 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center border border-white">
                          1
                        </span>
                      </div>
                      <span className="text-gray-700 font-medium">{actor.name}</span>
                    </div>
                  </td>
                  <td className="px-8 py-4 text-gray-600">{actor.email}</td>
                  <td className="px-8 py-4">
                    <span className="bg-[#f0fdf4] text-[#166534] px-2 py-0.5 rounded text-[12px] font-semibold border border-[#dcfce7]">
                      {actor.status.charAt(0).toUpperCase() + actor.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-8 py-4 text-gray-500 border-b-0">
                    <span className="border-b border-dotted border-gray-400">{actor.lastUpdated}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer / Pagination */}
        <div className="px-8 py-4 flex items-center justify-between bg-white border-t border-gray-100">
          <span className="text-[13px] text-gray-500 font-medium">Showing <span className="text-gray-900">4</span> of <span className="text-gray-900">4</span></span>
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
