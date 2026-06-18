import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import DashboardLayout from './dashboard/DashboardLayout'
import Overview from './dashboard/Overview'
import Integrations from './dashboard/Integrations'
import ReceiptHistory from './dashboard/ReceiptHistory'
import Settings from './dashboard/Settings'
import B2BLayout from './b2b/B2BLayout';
import B2BOverview from './b2b/B2BOverview';
import TeamManagement from './b2b/TeamManagement';
import DutyOfCare from './b2b/DutyOfCare';
import KarmaDashboard from './b2b/KarmaDashboard';
import SupportChat from './components/SupportChat';

const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#ECEFF1] text-[#1A237E] font-sans">
      <header className="bg-[#1A237E] text-white py-4 px-6 md:px-12 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-amber-500 rounded-md flex items-center justify-center font-bold text-[#1A237E]">T</div>
          <span className="text-xl font-bold text-nowrap">Thomas <span className="text-[#FF8F00]">AI</span></span>
        </div>
        <nav className="hidden md:flex space-x-8 font-medium">
          <a href="#features" className="hover:text-amber-400 transition">Features</a>
          <a href="#pricing" className="hover:text-amber-400 transition">Pricing</a>
          <a href="/dashboard" className="text-amber-500 font-bold hover:text-amber-400 transition">Demo Dashboard</a>
          <a href="/b2b" className="text-amber-500 font-bold hover:text-amber-400 transition">B2B Portal</a>
        </nav>
        <a href="#waitlist" className="bg-[#FF8F00] text-[#1A237E] px-5 py-2 rounded-lg font-bold hover:bg-amber-400 transition shadow-lg">
          Join the Waitlist →
        </a>
      </header>
      <section className="bg-[#1A237E] text-white pt-20 pb-32 px-6 md:px-12 relative overflow-hidden text-nowrap">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center gap-12">
          <div className="flex-1 text-center md:text-left">
            <h1 className="text-5xl md:text-7xl font-extrabold leading-tight mb-6">
              The AI assistant <br />
              <span className="text-[#FF8F00]">that pays for itself.</span>
            </h1>
            <p className="text-xl md:text-2xl text-blue-100 mb-8 max-w-lg">
              Split-ticket savings. Automated Delay Repay. Live train tracking. All in one WhatsApp chat.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
              <a href="#waitlist" className="bg-[#FF8F00] text-[#1A237E] px-8 py-3 rounded-lg font-bold hover:bg-amber-400 transition shadow-lg text-center">
                Get Started
              </a>
              <a href="/api/accounting/login/QuickBooks" className="inline-block transition hover:opacity-80">
                <img 
                  src="https://static.developer.intuit.com/i/ab79093d-9cc2-4090-80ba-ae147efb4ca6" 
                  alt="Sign in with Intuit" 
                  className="h-[46px]"
                />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<Overview />} />
          <Route path="integrations" element={<Integrations />} />
          <Route path="receipts" element={<ReceiptHistory />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="/b2b" element={<B2BLayout />}>
          <Route index element={<B2BOverview />} />
          <Route path="team" element={<TeamManagement />} />
          <Route path="duty-of-care" element={<DutyOfCare />} />
          <Route path="karma" element={<KarmaDashboard />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <SupportChat />
    </BrowserRouter>
  )
}

export default App
