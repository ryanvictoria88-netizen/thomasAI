import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Users, Map, Award, Settings, LogOut, BarChart3, Briefcase } from 'lucide-react';

const B2BLayout: React.FC = () => {
  return (
    <div className="flex min-h-screen bg-[#0F172A]">
      {/* Sidebar */}
      <aside className="w-64 bg-[#1E293B] text-white flex flex-col border-r border-slate-800">
        <div className="p-6 flex items-center space-x-2">
          <div className="w-8 h-8 bg-amber-500 rounded-md flex items-center justify-center font-bold text-[#1A237E]">T</div>
          <div className="flex flex-col">
            <span className="text-lg font-bold text-white leading-tight">Thomas AI</span>
            <span className="text-[10px] text-amber-500 font-bold tracking-widest uppercase">For Business</span>
          </div>
        </div>
        
        <nav className="flex-1 mt-6 px-4 space-y-2">
          <NavLink
            to="/b2b"
            end
            className={({ isActive }) =>
              `flex items-center space-x-3 px-4 py-3 rounded-lg transition ${
                isActive ? 'bg-amber-500 text-[#1A237E] font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink
            to="/b2b/team"
            className={({ isActive }) =>
              `flex items-center space-x-3 px-4 py-3 rounded-lg transition ${
                isActive ? 'bg-amber-500 text-[#1A237E] font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <Users size={20} />
            <span>Team Management</span>
          </NavLink>
          <NavLink
            to="/b2b/duty-of-care"
            className={({ isActive }) =>
              `flex items-center space-x-3 px-4 py-3 rounded-lg transition ${
                isActive ? 'bg-amber-500 text-[#1A237E] font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <Map size={20} />
            <span>Duty of Care</span>
          </NavLink>
          <NavLink
            to="/b2b/karma"
            className={({ isActive }) =>
              `flex items-center space-x-3 px-4 py-3 rounded-lg transition ${
                isActive ? 'bg-amber-500 text-[#1A237E] font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <Award size={20} />
            <span>Commuter Karma</span>
          </NavLink>
          <div className="pt-4 pb-2 px-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Analysis</div>
          <NavLink
            to="/b2b/reports"
            className="flex items-center space-x-3 px-4 py-3 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <BarChart3 size={20} />
            <span>ESG Reports</span>
          </NavLink>
          <NavLink
            to="/b2b/settings"
            className={({ isActive }) =>
              `flex items-center space-x-3 px-4 py-3 rounded-lg transition ${
                isActive ? 'bg-amber-500 text-[#1A237E] font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <Settings size={20} />
            <span>Settings</span>
          </NavLink>
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="bg-slate-800/50 rounded-xl p-4 mb-4">
            <div className="flex items-center space-x-3 mb-2">
              <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center">
                <Briefcase size={16} className="text-white" />
              </div>
              <div className="text-xs">
                <p className="text-white font-bold">Acme Corp</p>
                <p className="text-slate-400 text-[10px]">Enterprise Plan</p>
              </div>
            </div>
          </div>
          <button className="flex items-center space-x-3 px-4 py-3 w-full text-slate-400 hover:text-white transition">
            <LogOut size={20} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-[#0F172A] text-white">
        <header className="bg-[#1E293B] border-b border-slate-800 py-4 px-8 flex justify-between items-center sticky top-0 z-10">
          <h1 className="text-xl font-bold text-white">B2B Manager Portal</h1>
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <p className="text-sm font-bold text-white">Alex Manager</p>
              <p className="text-[10px] text-amber-500 font-bold uppercase tracking-tight">Travel Administrator</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-slate-700 border-2 border-amber-500 flex items-center justify-center text-white font-bold">
              AM
            </div>
          </div>
        </header>
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default B2BLayout;
