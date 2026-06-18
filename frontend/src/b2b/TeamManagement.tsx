import React, { useState, useEffect } from 'react';
import { Search, Filter, Mail, RefreshCw, CheckCircle2, AlertCircle, Clock, Trophy } from 'lucide-react';
import axios from 'axios';

interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  lifetime_savings: number;
  status: 'Active' | 'Invited' | 'Pending';
  lastSync: string;
  syncStatus: 'Connected' | 'Card Expired' | 'Sync Failed' | 'Pending';
}

const TeamManagement: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const response = await axios.get('/api/b2b/employees', {
          headers: { 'x-company-id': 'comp-1' }
        });
        
        // Mocking extra fields that might not be in the basic backend response yet
        const enrichedData = response.data.map((emp: any) => ({
          ...emp,
          status: emp.status || 'Active',
          lastSync: emp.lastSync || 'Today 09:34',
          syncStatus: emp.syncStatus || (Math.random() > 0.2 ? 'Connected' : 'Sync Failed')
        }));
        
        setEmployees(enrichedData);
      } catch (error) {
        console.error('Error fetching employees:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchEmployees();
  }, []);

  const filteredEmployees = employees.filter(emp => 
    emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="text-white">Loading Team...</div>;

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-white">Team Management</h2>
          <p className="text-slate-400 mt-1">Sync Reliability: <span className="text-green-400 font-bold">94%</span> — 46 of 49 employees synced successfully this month</p>
        </div>
        <button className="bg-amber-500 hover:bg-amber-400 text-[#1A237E] px-6 py-3 rounded-xl font-bold transition shadow-lg flex items-center space-x-2">
          <Mail size={18} />
          <span>Invite Employee</span>
        </button>
      </div>

      <div className="bg-gradient-to-r from-amber-500/10 to-transparent p-6 rounded-2xl border border-amber-500/20 flex items-center space-x-6">
        <div className="w-16 h-16 bg-amber-500/20 rounded-full flex items-center justify-center border border-amber-500/30">
          <Trophy className="text-amber-500" size={32} />
        </div>
        <div>
          <h3 className="text-lg font-bold text-white">Top Saver: {employees.length > 0 ? employees[0].name : '...'}</h3>
          <p className="text-slate-400">Saved £248.50 this quarter with split-ticketing + Delay Repay</p>
        </div>
      </div>

      <div className="bg-[#1E293B] rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
        <div className="p-6 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <input 
              type="text" 
              placeholder="Search by name or email..."
              className="w-full bg-slate-900 border-slate-700 text-slate-300 rounded-xl pl-10 pr-4 py-2 focus:ring-amber-500 focus:border-amber-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center space-x-3">
            <button className="flex items-center space-x-2 px-4 py-2 bg-slate-800 text-slate-300 rounded-lg border border-slate-700 hover:bg-slate-700 transition text-sm">
              <Filter size={16} />
              <span>Filter</span>
            </button>
            <button className="flex items-center space-x-2 px-4 py-2 bg-slate-800 text-slate-300 rounded-lg border border-slate-700 hover:bg-slate-700 transition text-sm">
              <RefreshCw size={16} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-800/50 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Last Sync</th>
                <th className="px-6 py-4">Sync Status</th>
                <th className="px-6 py-4">Lifetime Savings</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredEmployees.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-800/30 transition group">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center font-bold text-slate-300 border border-slate-600">
                        {emp.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{emp.name}</p>
                        <p className="text-xs text-slate-500">{emp.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      emp.status === 'Active' ? 'bg-green-500/10 text-green-400' : 
                      emp.status === 'Invited' ? 'bg-blue-500/10 text-blue-400' : 
                      'bg-slate-500/10 text-slate-400'
                    }`}>
                      {emp.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-400">
                    <div className="flex items-center space-x-1">
                      <Clock size={14} className="text-slate-500" />
                      <span>{emp.lastSync}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      {emp.syncStatus === 'Connected' ? (
                        <CheckCircle2 size={16} className="text-green-500" />
                      ) : (
                        <AlertCircle size={16} className="text-amber-500" />
                      )}
                      <span className={`text-sm font-medium ${
                        emp.syncStatus === 'Connected' ? 'text-green-400' : 'text-amber-400'
                      }`}>
                        {emp.syncStatus}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm font-bold text-white">
                    £{emp.lifetime_savings?.toFixed(2) || '0.00'}
                  </td>
                  <td className="px-6 py-4">
                    <button className="text-amber-500 hover:text-amber-400 font-bold text-sm transition">
                      {emp.syncStatus === 'Connected' ? 'Manage' : 'Retry Sync'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default TeamManagement;
