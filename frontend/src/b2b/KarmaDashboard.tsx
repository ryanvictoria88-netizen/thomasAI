import React, { useState } from 'react';
import { Award, Gift, Zap, Star, Users, ArrowRight } from 'lucide-react';

interface KarmaStats {
  totalPoints: number;
  topTierCount: number;
  activeChallenges: number;
  perksRedeemed: number;
}

const KarmaDashboard: React.FC = () => {
  const [stats] = useState<KarmaStats>({
    totalPoints: 125400,
    topTierCount: 12,
    activeChallenges: 3,
    perksRedeemed: 45
  });

  // In a real app, we'd fetch this from /api/karma/team-summary or similar
  
  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-white">Commuter Karma</h2>
          <p className="text-slate-400 mt-1">Reward your team for sustainable and efficient travel choices.</p>
        </div>
        <div className="flex items-center space-x-2 bg-amber-500/10 border border-amber-500/20 px-4 py-2 rounded-xl">
          <Star className="text-amber-500" size={18} fill="currentColor" />
          <span className="text-amber-500 font-bold">Team Karma: {stats.totalPoints.toLocaleString()}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Total Points', value: stats.totalPoints.toLocaleString(), icon: <Zap size={20} className="text-yellow-400" /> },
          { label: 'Platinum Members', value: stats.topTierCount, icon: <Award size={20} className="text-blue-400" /> },
          { label: 'Active Challenges', value: stats.activeChallenges, icon: <Users size={20} className="text-emerald-400" /> },
          { label: 'Perks Redeemed', value: stats.perksRedeemed, icon: <Gift size={20} className="text-purple-400" /> },
        ].map((item, i) => (
          <div key={i} className="bg-[#1E293B] p-6 rounded-2xl border border-slate-800 shadow-xl">
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-2 bg-slate-800 rounded-lg">{item.icon}</div>
              <span className="text-slate-400 text-sm font-medium">{item.label}</span>
            </div>
            <p className="text-2xl font-bold text-white">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-[#1E293B] rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
          <div className="p-6 border-b border-slate-800 bg-slate-800/30">
            <h3 className="text-lg font-bold text-white">Corporate Rewards Program</h3>
          </div>
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl border border-slate-700">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-emerald-500/20 rounded-lg flex items-center justify-center text-emerald-400">
                  <Gift size={24} />
                </div>
                <div>
                  <p className="font-bold text-white">Friday Coffee Pass</p>
                  <p className="text-xs text-slate-400">500 Karma points per employee</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-emerald-400 uppercase">Active</span>
                <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" />
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl border border-slate-700 opacity-60">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-slate-700 rounded-lg flex items-center justify-center text-slate-400">
                   <Zap size={24} />
                </div>
                <div>
                  <p className="font-bold text-white">Uber Credit (£10)</p>
                  <p className="text-xs text-slate-400">2,000 Karma points per employee</p>
                </div>
              </div>
              <button className="text-xs font-bold text-amber-500 hover:underline">Enable</button>
            </div>

            <button className="w-full py-4 border-2 border-dashed border-slate-700 rounded-xl text-slate-500 hover:text-slate-300 hover:border-slate-500 transition text-sm font-bold flex items-center justify-center space-x-2">
              <span>+ Add New Corporate Perk</span>
            </button>
          </div>
        </div>

        <div className="bg-[#1E293B] rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
          <div className="p-6 border-b border-slate-800 bg-slate-800/30 flex justify-between items-center">
            <h3 className="text-lg font-bold text-white">Sustainable Travel Leaderboard</h3>
            <button className="text-xs text-amber-500 font-bold hover:underline">Full Standings</button>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {[
                { name: 'Sarah Chen', points: 4250, rank: 1, co2: '120kg' },
                { name: 'Marcus Brown', points: 3800, rank: 2, co2: '105kg' },
                { name: 'Emma Davies', points: 3650, rank: 3, co2: '98kg' },
                { name: 'James Wilson', points: 2900, rank: 4, co2: '82kg' }
              ].map((user, i) => (
                <div key={i} className="flex items-center justify-between p-3 hover:bg-slate-800 rounded-xl transition group">
                  <div className="flex items-center space-x-4">
                    <span className={`w-6 text-center text-sm font-bold ${i === 0 ? 'text-amber-500' : 'text-slate-500'}`}>
                      #{user.rank}
                    </span>
                    <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center font-bold text-slate-300">
                      {user.name[0]}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{user.name}</p>
                      <p className="text-[10px] text-slate-500 uppercase font-bold tracking-tight">{user.co2} CO₂ Saved</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-amber-500">{user.points}</p>
                    <p className="text-[10px] text-slate-500 uppercase font-bold">Karma</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-8 shadow-2xl relative overflow-hidden group">
         <div className="absolute top-0 right-0 p-12 opacity-10 transform translate-x-12 -translate-y-12 transition-transform group-hover:scale-110">
            <Zap size={240} />
         </div>
         <div className="relative z-10 max-w-lg">
            <h2 className="text-2xl font-bold text-white mb-2">Boost Team Adoption</h2>
            <p className="text-blue-100 mb-6">Create a "Commute Challenge" this month to double karma points for every split-ticket booked by the team.</p>
            <button className="bg-white text-blue-600 px-6 py-3 rounded-xl font-bold hover:bg-blue-50 transition shadow-lg flex items-center space-x-2">
              <span>Launch Challenge</span>
              <ArrowRight size={18} />
            </button>
         </div>
      </div>
    </div>
  );
};

export default KarmaDashboard;
