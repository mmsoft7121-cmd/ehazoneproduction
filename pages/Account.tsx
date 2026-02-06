
import React, { useState } from 'react';
import { Edit2, Copy, HelpCircle, Trash2, Info, X } from 'lucide-react';

export const AccountPage: React.FC = () => {
  const [accountInfo, setAccountInfo] = useState({
    name: 'Ehealth Africa Foundation',
    id: '4632c0e4-8ad9-4646-a456-d9d6a80fa6c2',
    slug: 'constant_proportion'
  });
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [editForm, setEditForm] = useState({ name: accountInfo.name, slug: accountInfo.slug });
  const [isDeleted, setIsDeleted] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          <h1 className="text-2xl font-semibold text-gray-900">Account Settings</h1>
          <HelpCircle size={18} className="text-gray-400 cursor-pointer shrink-0" />
        </div>
      </div>

      {/* Main Account Settings Card */}
      <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
            <h2 className="text-[17px] font-semibold text-gray-800">Account Settings</h2>
            <button onClick={() => setIsEditOpen(true)} className="flex items-center justify-center space-x-2 bg-[#7c3aed] text-white px-4 py-2 rounded text-[13px] font-bold hover:bg-[#6d28d9] transition w-full sm:w-auto">
              <Edit2 size={14} />
              <span>Edit Account</span>
            </button>
          </div>

          <div className="bg-[#f9f9f9] rounded-lg p-4 sm:p-8 overflow-hidden">
            <div className="max-w-2xl space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 items-start sm:items-center gap-1 sm:gap-4">
                <span className="text-[11px] sm:text-[13px] font-bold text-gray-500 uppercase tracking-wider sm:text-right sm:pr-12">Account Name</span>
                <span className="sm:col-span-2 text-[14px] text-gray-700 font-medium break-all sm:break-normal">{accountInfo.name}</span>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 items-start sm:items-center gap-1 sm:gap-4">
                <span className="text-[11px] sm:text-[13px] font-bold text-gray-500 uppercase tracking-wider sm:text-right sm:pr-12">Account ID</span>
                <span className="sm:col-span-2 text-[14px] text-gray-500 font-mono break-all">{accountInfo.id}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 items-start sm:items-center gap-1 sm:gap-4">
                <span className="text-[11px] sm:text-[13px] font-bold text-gray-500 uppercase tracking-wider sm:text-right sm:pr-12">Account Slug</span>
                <div className="sm:col-span-2 flex items-center space-x-2">
                  <span className="text-[14px] text-gray-500 font-mono break-all">{accountInfo.slug}</span>
                  <button className="text-gray-400 hover:text-gray-600 transition shrink-0" onClick={() => navigator.clipboard.writeText(accountInfo.slug)}>
                    <Copy size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isEditOpen && !isDeleted && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-semibold text-lg text-gray-900">Edit Account</h3>
              <button onClick={() => setIsEditOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setAccountInfo({ ...accountInfo, name: editForm.name, slug: editForm.slug });
                setIsEditOpen(false);
              }}
              className="p-6 space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Account Name</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Account Slug</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7c3aed] focus:border-transparent"
                  value={editForm.slug}
                  onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-[#7c3aed] rounded-md hover:bg-[#6d28d9]"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Notifications Card */}
      <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
            <h2 className="text-[17px] font-semibold text-gray-800">Notifications</h2>
            <button className="flex items-center justify-center space-x-2 bg-[#7c3aed] text-white px-4 py-2 rounded text-[13px] font-bold hover:bg-[#6d28d9] transition w-full sm:w-auto">
              <Edit2 size={14} />
              <span>Edit Notifications</span>
            </button>
          </div>

          <div className="overflow-x-auto border border-gray-100 rounded">
            <table className="w-full text-left min-w-[300px]">
              <thead>
                <tr className="bg-[#f9f9f9] text-[11px] font-bold text-gray-500 border-b border-gray-100 uppercase tracking-widest">
                  <th className="px-6 py-3 whitespace-nowrap">Notification Type</th>
                  <th className="px-6 py-3 whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="text-[13px]">
                <tr>
                  <td className="px-6 py-4 text-gray-600 font-medium">Gateway Upgrade Available</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="bg-[#eefdf5] text-[#166534] px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider border border-[#dcfce7]">
                      Enabled
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Danger Zone Card */}
      <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
            <h2 className="text-[17px] font-semibold text-gray-800">Danger zone</h2>
            <button onClick={() => setIsDeleteOpen(true)} className="flex items-center justify-center space-x-2 border border-[#ffc9c9] text-[#fa5252] px-4 py-2 rounded text-[13px] font-bold hover:bg-red-50 transition w-full sm:w-auto">
              <Trash2 size={14} />
              <span>Delete Account</span>
            </button>
          </div>

          <div className="space-y-4">
            <h3 className="text-[14px] font-bold text-gray-800">Terminate account</h3>
            <div className="flex items-center space-x-3 text-gray-500">
              <div className="text-red-400 shrink-0">
                <Info size={16} />
              </div>
              <p className="text-[14px]">Schedule your account for deletion.</p>
            </div>
          </div>
        </div>
      </div>

      {isDeleteOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-semibold text-lg text-gray-900">Confirm Deletion</h3>
              <button onClick={() => setIsDeleteOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-700">This action will delete the account configuration locally.</p>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setIsDeleteOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => { setIsDeleteOpen(false); setIsDeleted(true); }}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#dc2626] rounded-md hover:bg-[#b91c1c]"
                >
                  Delete Account
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isDeleted && (
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden p-6">
          <div className="text-center space-y-2">
            <h3 className="text-lg font-semibold text-gray-900">Account deleted</h3>
            <p className="text-sm text-gray-600">This workspace no longer has account settings.</p>
          </div>
        </div>
      )}
    </div>
  );
};
