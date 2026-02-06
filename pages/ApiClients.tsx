
import React from 'react';
import { Wrench, ExternalLink } from 'lucide-react';

export const ApiClientsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Title Section */}
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold text-gray-900">API Clients</h1>
        <p className="text-gray-500 text-[15px] max-w-4xl leading-relaxed">
          API Clients are used to manage Firezone configuration through a REST PortalAPI. See our <span className="text-[#7c3aed] font-medium cursor-pointer hover:underline">OpenAPI-powered docs</span> for more information.
        </p>
      </div>

      {/* Beta Callout Box */}
      <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden p-1">
        <div className="bg-[#e7f0fd] border border-[#bfdbfe] rounded-md p-10 flex flex-col items-center justify-center text-center space-y-3">
          <div className="flex items-center space-x-3 text-[#1e40af]">
            <Wrench size={20} />
            <h2 className="text-[15px] font-bold">REST API Beta</h2>
          </div>
          <p className="text-[#1e40af] text-[14px]">
            The REST API is currently in closed beta. <span className="underline font-semibold cursor-pointer">Click here</span> to request access.
          </p>
        </div>
      </div>
    </div>
  );
};
