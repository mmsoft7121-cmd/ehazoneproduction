
import React from 'react';
import { 
  Users, 
  Shield, 
  Server, 
  Activity,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

const data = [
  { name: 'Mon', active: 120 },
  { name: 'Tue', active: 150 },
  { name: 'Wed', active: 180 },
  { name: 'Thu', active: 140 },
  { name: 'Fri', active: 200 },
  { name: 'Sat', active: 80 },
  { name: 'Sun', active: 60 },
];

const StatCard = ({ title, value, icon: Icon, trend, trendType }: any) => (
  <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
    <div className="flex items-center justify-between mb-4">
      <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
        <Icon size={24} />
      </div>
      <div className={`flex items-center text-sm ${trendType === 'up' ? 'text-green-600' : 'text-red-600'}`}>
        {trend}
        {trendType === 'up' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
      </div>
    </div>
    <h3 className="text-gray-500 text-sm font-medium">{title}</h3>
    <p className="text-2xl font-bold mt-1">{value}</p>
  </div>
);

export const Dashboard: React.FC = () => {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Users" value="452" icon={Users} trend="12%" trendType="up" />
        <StatCard title="Active Gateways" value="8 / 9" icon={Server} trend="1" trendType="down" />
        <StatCard title="Connected Devices" value="1,248" icon={Activity} trend="4%" trendType="up" />
        <StatCard title="Access Policies" value="86" icon={Shield} trend="5%" trendType="up" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h3 className="text-lg font-semibold mb-6">Network Activity (Last 7 Days)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="active" stroke="#4f46e5" fill="#eef2ff" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h3 className="text-lg font-semibold mb-6">Recent Audit Logs</h3>
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-medium">JD</div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">John Doe connected to HQ Site</p>
                    <p className="text-xs text-gray-500">2 minutes ago • Device: MacBook Pro</p>
                  </div>
                </div>
                <span className="text-xs font-medium px-2 py-1 bg-green-100 text-green-700 rounded-full">Success</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
