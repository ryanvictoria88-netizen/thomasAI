import React, { useState, useEffect } from 'react';
import { AlertTriangle, Send, MapPin, Clock, ShieldCheck, Info } from 'lucide-react';
import axios from 'axios';

interface ActiveJourney {
  id: string;
  employee_name: string;
  origin: string;
  destination: string;
  departure_time: string;
  arrival_time: string;
  status: string;
}

const DutyOfCare: React.FC = () => {
  const [activeJourneys, setActiveJourneys] = useState<ActiveJourney[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDutyOfCare = async () => {
      try {
        const response = await axios.get('/api/b2b/duty-of-care', {
          headers: { 'x-company-id': 'comp-1' }
        });
        setActiveJourneys(response.data);
      } catch (error) {
        console.error('Error fetching duty of care:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDutyOfCare();
  }, []);

  const disruptions = [
    'Avanti West Coast (Signal Failure)',
    'Thameslink (Overrun Engineering)',
    'Southern (Train Fault)'
  ];

  const affectedMembers = activeJourneys.filter(j => j.status.includes('Delayed'));

  if (loading) return <div className="text-white">Loading Duty of Care...</div>;

  return (
    <div className="space-y-6">
      {/* Disruption Alert Banner */}
      <div className="bg-amber-500 text-[#1A237E] p-4 rounded-xl flex items-center space-x-4 shadow-lg border border-amber-400 font-bold">
        <AlertTriangle size={24} className="flex-shrink-0" />
        <div className="flex-1">
          <span className="uppercase text-xs tracking-wider opacity-80">Active Disruptions</span>
          <p className="text-sm">
            {disruptions.length} Disruptions Detected — {disruptions.join(' • ')}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Map View Section */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#1E293B] rounded-2xl border border-slate-800 shadow-xl overflow-hidden min-h-[500px] relative">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-800/30">
              <h2 className="text-lg font-bold text-white flex items-center space-x-2">
                <MapPin size={20} className="text-blue-400" />
                <span>Duty of Care Map</span>
              </h2>
              <div className="flex space-x-4 text-[10px] font-bold uppercase tracking-wider">
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-slate-400">On Time</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-slate-400">Delayed &lt;15m</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                  <span className="text-slate-400">Delayed &gt;15m</span>
                </div>
              </div>
            </div>
            
            {/* Mock Map Background */}
            <div className="absolute inset-0 top-16 bg-[#0F172A] flex items-center justify-center opacity-40">
               <div className="w-full h-full p-12">
                  <svg viewBox="0 0 800 600" className="w-full h-full text-slate-800 stroke-current stroke-2 fill-none">
                    <path d="M400,50 Q450,150 420,300 T400,550" />
                    <path d="M100,200 Q250,220 420,300 T700,450" />
                    <path d="M200,100 Q300,250 420,300 T600,150" />
                    <circle cx="420" cy="300" r="10" className="fill-slate-800" />
                  </svg>
               </div>
            </div>

            {/* Employee Pins */}
            {activeJourneys.map((j, idx) => (
              <div 
                key={j.id}
                className="absolute transition-all duration-1000 group cursor-pointer"
                style={{ 
                  left: `${20 + (idx * 25)}%`, 
                  top: `${30 + (idx * 15)}%` 
                }}
              >
                <div className="flex flex-col items-center">
                  <div className="relative">
                    <div className={`w-12 h-12 rounded-full border-4 ${
                      j.status.includes('Delayed') ? 'border-amber-500 animate-pulse' : 'border-green-500'
                    } bg-slate-700 overflow-hidden flex items-center justify-center text-white font-bold`}>
                      {j.employee_name[0]}
                    </div>
                    <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-[#1E293B] ${
                       j.status.includes('Delayed') ? 'bg-amber-500' : 'bg-green-500'
                    }`} />
                  </div>
                  <div className="mt-2 bg-[#1E293B]/90 backdrop-blur-sm px-3 py-1 rounded-lg border border-slate-700 shadow-lg whitespace-nowrap">
                    <p className="text-[10px] font-bold text-white">{j.employee_name}</p>
                    <p className="text-[8px] text-slate-400">{j.origin} → {j.destination}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-[#1E293B] p-6 rounded-2xl border border-slate-800 shadow-xl">
            <h2 className="text-lg font-bold text-white mb-2 flex items-center space-x-2">
              <ShieldCheck className="text-emerald-400" size={20} />
              <span>Emergency Broadcast</span>
            </h2>
            <p className="text-sm text-slate-400 mb-6">
              Send a priority WhatsApp check-in to all employees currently traveling on disrupted routes.
            </p>
            <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-700 mb-6">
              <p className="text-xs text-slate-400 italic">"Thomas AI Alert: We see your route is affected by major disruption. Reply with 'OK' to confirm you're safe."</p>
            </div>
            <button className="w-full py-4 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition shadow-lg flex items-center justify-center space-x-2">
              <Send size={18} />
              <span>Send Broadcast to All Affected ({affectedMembers.length})</span>
            </button>
          </div>
        </div>

        {/* Affected Members Sidebar */}
        <div className="space-y-6">
          <div className="bg-[#1E293B] p-6 rounded-2xl border border-slate-800 shadow-xl flex flex-col h-full">
            <h2 className="text-lg font-bold text-white mb-6">Affected Team Members</h2>
            {affectedMembers.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-500 py-12">
                <ShieldCheck size={48} className="mb-4 opacity-20" />
                <p className="text-sm">No members currently delayed.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {affectedMembers.map(j => (
                  <div key={j.id} className="p-4 bg-slate-800/50 rounded-xl border border-slate-700 hover:border-amber-500/50 transition cursor-pointer">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center font-bold text-slate-300 border border-slate-600">
                        {j.employee_name[0]}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{j.employee_name}</p>
                        <p className="text-xs text-slate-400">{new Date(j.departure_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} {j.origin} → {j.destination}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 text-amber-500 font-bold text-xs uppercase tracking-tighter">
                        <Clock size={14} />
                        <span>{j.status}</span>
                      </div>
                      <button className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-slate-300 transition">
                         <Info size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DutyOfCare;
