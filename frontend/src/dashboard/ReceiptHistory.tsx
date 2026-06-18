import React from 'react';
import { Download, CheckCircle, Clock, Search, Filter } from 'lucide-react';

const ReceiptHistory: React.FC = () => {
  // Mock data
  const receipts = [
    { id: 'REC-12345', date: '2026-06-12', route: 'London Paddington → Oxford', amount: 45.50, status: 'Synced', platform: 'Xero' },
    { id: 'REC-12344', date: '2026-06-10', route: 'York → London Kings Cross', amount: 32.20, status: 'Synced', platform: 'Xero' },
    { id: 'REC-12340', date: '2026-06-05', route: 'Reading → Bristol Temple Meads', amount: 28.00, status: 'Pending', platform: 'Xero' },
    { id: 'REC-12338', date: '2026-06-01', route: 'London Euston → Manchester Piccadilly', amount: 89.00, status: 'Synced', platform: 'Xero' },
  ];

  return (
    <div className="max-w-5xl">
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Receipt History</h2>
          <p className="text-gray-600 mt-2">View and download your past rail journey receipts.</p>
        </div>
        
        <div className="flex gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
            <input type="text" placeholder="Search routes..." className="pl-10 pr-4 py-2 bg-white border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none" />
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 transition">
            <Filter size={18} />
            Filter
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Date</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Journey</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Amount</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Accounting Status</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {receipts.map((receipt) => (
              <tr key={receipt.id} className="hover:bg-gray-50 transition">
                <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                  {new Date(receipt.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-medium text-gray-900">{receipt.route}</div>
                  <div className="text-xs text-gray-400">Ref: {receipt.id}</div>
                </td>
                <td className="px-6 py-4 text-sm font-bold text-gray-900">
                  £{receipt.amount.toFixed(2)}
                </td>
                <td className="px-6 py-4">
                  <span className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    receipt.status === 'Synced' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {receipt.status === 'Synced' ? <CheckCircle size={14} /> : <Clock size={14} />}
                    {receipt.status} {receipt.platform ? `to ${receipt.platform}` : ''}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <button className="text-amber-600 hover:text-amber-700 font-bold text-sm flex items-center gap-1">
                    <Download size={16} />
                    PDF
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ReceiptHistory;
