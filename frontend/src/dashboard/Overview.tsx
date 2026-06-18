import React from 'react';
import { TrendingUp, Leaf, Train, CreditCard, ChevronRight } from 'lucide-react';

const Overview: React.FC = () => {
  return (
    <div className="max-w-6xl">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 text-nowrap">Welcome back, John! 👋</h2>
        <p className="text-gray-600 mt-2">Here's how much Thomas AI has saved you this month.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-green-100 rounded-lg text-green-600">
              <TrendingUp size={24} />
            </div>
            <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded">+12%</span>
          </div>
          <p className="text-sm font-medium text-gray-500">Total Savings</p>
          <h3 className="text-2xl font-bold text-gray-900">£142.80</h3>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
              <Leaf size={24} />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-500">CO2 Saved</p>
          <h3 className="text-2xl font-bold text-gray-900">84.5 kg</h3>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-amber-100 rounded-lg text-amber-600">
              <Train size={24} />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-500">Total Journeys</p>
          <h3 className="text-2xl font-bold text-gray-900">18</h3>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-purple-100 rounded-lg text-purple-600">
              <CreditCard size={24} />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-500">Delay Repay Won</p>
          <h3 className="text-2xl font-bold text-gray-900">£35.00</h3>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center">
            <h3 className="font-bold text-gray-800">Recent Activity</h3>
            <button className="text-sm text-amber-600 font-bold flex items-center">
              View All <ChevronRight size={16} />
            </button>
          </div>
          <div className="p-0">
            <div className="divide-y divide-gray-100 text-nowrap overflow-hidden">
              {[
                { type: 'Booking', title: 'London to Oxford', date: 'Today, 09:15', status: 'Saved £12.40' },
                { type: 'Sync', title: 'Receipt Synced to Xero', date: 'Yesterday, 18:30', status: 'Success' },
                { type: 'Refund', title: 'Delay Repay Approved', date: '12 Jun, 14:20', status: '+£15.00' },
                { type: 'Booking', title: 'York to London', date: '10 Jun, 10:45', status: 'Saved £8.20' },
              ].map((item, i) => (
                <div key={i} className="p-4 flex justify-between items-center hover:bg-gray-50 transition">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{item.title}</p>
                    <p className="text-xs text-gray-500">{item.date}</p>
                  </div>
                  <span className="text-sm font-bold text-green-600">{item.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-[#1A237E] rounded-xl shadow-lg p-8 text-white relative overflow-hidden">
          <div className="relative z-10">
            <h3 className="text-2xl font-bold mb-4">Refer a friend, get a month free!</h3>
            <p className="text-blue-100 mb-6 max-w-sm text-nowrap">
              Share the magic of Thomas AI. When a friend joins Plus, you both get a month of premium for free.
            </p>
            <button className="bg-amber-500 text-[#1A237E] px-6 py-2 rounded-lg font-bold hover:bg-amber-400 transition shadow-md">
              Invite Friends
            </button>
          </div>
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full -ml-12 -mb-12"></div>
        </div>
      </div>
    </div>
  );
};

export default Overview;
