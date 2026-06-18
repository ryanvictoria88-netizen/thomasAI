import React, { useState, useEffect } from 'react';
import { TrendingUp, Leaf, Train, Users, ArrowUpRight, ArrowDownRight, Clock } from 'lucide-react';
import axios from 'axios';

interface Stats {
  totalSavings: number;
  activeUsers: number;
  recoveredClaims: number;
  totalEmployees: number;
  adoptionRate: number;
  activeJourneys: number;
  co2Saved: number;
}

const B2BOverview: React.FC = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await axios.get('/api/b2b/summary', {
          headers: { 'x-company-id': 'comp-1' }
        });
        setStats(response.data);
      } catch (error) {
        console.error('Error fetching B2B stats:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <div className="text-white">Loading Overview...</div>;

  const cards = [
    {
      title: 'Total Savings',
      value: `£${stats?.totalSavings.toLocaleString()}`,
      change: '+16%',
      isPositive: true,
      icon: <TrendingUp className="text-green-400" />,
      subtext: 'vs last month'
    },
    {
      title: 'CO₂ Saved',
      value: `${stats?.co2Saved.toFixed(1)} tonnes`,
      change: '+12%',
      isPositive: true,
      icon: <Leaf className="text-emerald-400" />,
      subtext: 'ESG contribution'
    },
    {
      title: 'Active Journeys',
      value: stats?.activeJourneys.toString(),
      change: 'Live',
      isPositive: true,
      icon: <Train className="text-blue-400" />,
      subtext: 'Employees on transit'
    },
    {
      title: 'Adoption Rate',
      value: `${stats?.adoptionRate.toFixed(1)}%`,
      change: `${stats?.activeUsers}/${stats?.totalEmployees}`,
      isPositive: true,
      icon: <Users className="text-amber-400" />,
      subtext: 'Active employees'
    }
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, idx) => (
          <div key={idx} className="bg-[#1E293B] p-6 rounded-2xl border border-slate-800 shadow-xl">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-slate-800 rounded-xl">
                {card.icon}
              </div>
              <div className={`flex items-center space-x-1 text-xs font-bold ${card.isPositive ? 'text-green-400' : 'text-red-400'}`}>
                <span>{card.change}</span>
                {card.isPositive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
              </div>
            </div>
            <h3 className="text-slate-400 text-sm font-medium">{card.title}</h3>
            <p className="text-2xl font-bold text-white mt-1">{card.value}</p>
            <p className="text-xs text-slate-500 mt-2">{card.subtext}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-[#1E293B] p-8 rounded-2xl border border-slate-800 shadow-xl">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-xl font-bold text-white">Spend vs Savings</h2>
              <p className="text-sm text-slate-400">Company-wide travel efficiency</p>
            </div>
            <select className="bg-slate-800 border-none text-slate-300 text-sm rounded-lg px-4 py-2">
              <option>Last 6 Months</option>
              <option>Year to Date</option>
            </select>
          </div>
          <div className="h-64 flex items-end justify-between space-x-2">
            {/* Mock chart bars */}
            {[40, 55, 45, 70, 60, 85, 75].map((val, i) => (
              <div key={i} className="flex-1 flex flex-col items-center group">
                <div className="relative w-full flex flex-col justify-end h-48">
                  <div 
                    className="w-full bg-blue-500/20 rounded-t-lg transition-all group-hover:bg-blue-500/40" 
                    style={{ height: `${val}%` }}
                  />
                  <div 
                    className="absolute bottom-0 w-full bg-amber-500 rounded-t-lg transition-all group-hover:bg-amber-400" 
                    style={{ height: `${val * 0.4}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-500 mt-4 font-bold uppercase">
                  {['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'][i]}
                </span>
              </div>
            ))}
          </div>
          <div className="flex space-x-6 mt-8">
            <div className="flex items-center space-x-2 text-xs">
              <div className="w-3 h-3 bg-blue-500 rounded-full" />
              <span className="text-slate-400">Total Spend</span>
            </div>
            <div className="flex items-center space-x-2 text-xs">
              <div className="w-3 h-3 bg-amber-500 rounded-full" />
              <span className="text-slate-400">Total Savings</span>
            </div>
          </div>
        </div>

        <div className="bg-[#1E293B] p-8 rounded-2xl border border-slate-800 shadow-xl">
          <h2 className="text-xl font-bold text-white mb-6">Recent Activity</h2>
          <div className="space-y-6">
            {[
              { type: 'booking', user: 'Sarah Chen', action: 'booked London → Paris', time: '10m ago' },
              { type: 'claim', user: 'Thomas AI', action: 'filed Delay Repay for James', time: '2h ago' },
              { type: 'join', user: 'Emma Davies', action: 'joined the team', time: '5h ago' },
              { type: 'booking', user: 'Marcus Brown', action: 'booked Bristol → Manchester', time: 'Yesterday' }
            ].map((activity, i) => (
              <div key={i} className="flex items-start space-x-4">
                <div className={`p-2 rounded-lg ${
                  activity.type === 'booking' ? 'bg-blue-500/10 text-blue-400' :
                  activity.type === 'claim' ? 'bg-amber-500/10 text-amber-400' :
                  'bg-emerald-500/10 text-emerald-400'
                }`}>
                  {activity.type === 'booking' ? <Train size={16} /> : 
                   activity.type === 'claim' ? <TrendingUp size={16} /> :
                   <Users size={16} />}
                </div>
                <div>
                  <p className="text-sm text-slate-200">
                    <span className="font-bold">{activity.user}</span> {activity.action}
                  </p>
                  <div className="flex items-center space-x-1 text-[10px] text-slate-500 mt-1 uppercase font-bold">
                    <Clock size={10} />
                    <span>{activity.time}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button className="w-full mt-8 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-bold rounded-xl transition">
            View All Activity
          </button>
        </div>
      </div>
    </div>
  );
};

export default B2BOverview;
