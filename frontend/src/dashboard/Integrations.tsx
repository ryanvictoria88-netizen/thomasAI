import React from 'react';
import { RefreshCw } from 'lucide-react';

const Integrations: React.FC = () => {
  const integrations = [
    { name: 'WhatsApp', status: 'Connected', icon: '📱', details: 'Active for live alerts and booking.' },
    { name: 'Xero', status: 'Connected', icon: '💹', details: 'Receipts automatically synced.' },
    { name: 'QuickBooks', status: 'Not Connected', icon: '📊', details: 'Connect to sync your business travel.' },
    { name: 'Discord', status: 'Not Connected', icon: '💬', details: 'Get alerts in your Discord server.' },
  ];

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">Integrations</h2>
        <p className="text-gray-600 mt-2">Manage your connections to external apps and services.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {integrations.map((app) => (
          <div key={app.name} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex justify-between items-start mb-4">
              <div className="text-3xl">{app.icon}</div>
              <span className={`text-xs font-bold px-2 py-1 rounded ${
                app.status === 'Connected' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'
              }`}>
                {app.status}
              </span>
            </div>
            <h3 className="text-lg font-bold text-gray-900">{app.name}</h3>
            <p className="text-sm text-gray-500 mt-1 mb-4">{app.details}</p>
            <button className={`w-full py-2 rounded-lg font-bold text-sm transition ${
              app.status === 'Connected' 
                ? 'border border-gray-200 text-gray-700 hover:bg-gray-50' 
                : 'bg-[#1A237E] text-white hover:bg-blue-900 shadow-md'
            }`}>
              {app.status === 'Connected' ? 'Disconnect' : 'Connect Now'}
            </button>
          </div>
        ))}
      </div>

      <div className="mt-10 p-6 bg-amber-50 rounded-xl border border-amber-100 flex items-start space-x-4">
        <div className="p-2 bg-amber-100 rounded-lg text-amber-600">
          <RefreshCw size={24} />
        </div>
        <div>
          <h4 className="font-bold text-amber-900">Sync in progress...</h4>
          <p className="text-sm text-amber-800 mt-1">
            We're currently updating your transaction history with Xero. This might take a few minutes.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Integrations;
