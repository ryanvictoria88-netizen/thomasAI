import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Mail, Save, Bell, User } from 'lucide-react';

const Settings: React.FC = () => {
  const [expenseEmail, setExpenseEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const userId = 'user-1'; // Hardcoded for demo

  useEffect(() => {
    fetchPrefs();
  }, []);

  const fetchPrefs = async () => {
    try {
      const response = await axios.get(`/api/user/preferences/${userId}`);
      if (response.data.expenseEmail) {
        setExpenseEmail(response.data.expenseEmail);
      }
    } catch (error) {
      console.error('Error fetching preferences:', error);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.post(`/api/user/preferences/${userId}`, {
        expenseEmail
      });
      alert('Settings saved!');
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">Account Settings</h2>
        <p className="text-gray-600 mt-2">Manage your profile and travel preferences.</p>
      </div>

      <div className="space-y-6">
        {/* Profile Card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <User size={18} className="text-amber-500" />
              Profile Information
            </h3>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input type="text" className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none" defaultValue="John Doe" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                <input type="email" className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none" defaultValue="john.doe@example.com" />
              </div>
            </div>
          </div>
        </div>

        {/* Expense Forwarding Card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Mail size={18} className="text-amber-500" />
              Expense Forwarding
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Add a specialized expense email address (e.g. from Concur, Expensify, or your accountant). Every receipt will be automatically BCC'd here.
            </p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Forwarding Email</label>
              <div className="relative">
                <input 
                  type="email" 
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none" 
                  placeholder="receipts@concur.com"
                  value={expenseEmail}
                  onChange={(e) => setExpenseEmail(e.target.value)}
                />
                <Mail className="absolute left-3 top-2.5 text-gray-400" size={18} />
              </div>
            </div>
          </div>
        </div>

        {/* Notifications Card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Bell size={18} className="text-amber-500" />
              Preferences
            </h3>
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 text-amber-600 border-gray-300 rounded focus:ring-amber-500" defaultChecked />
                <span className="text-sm text-gray-700">Auto-file Delay Repay claims (Plus only)</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 text-amber-600 border-gray-300 rounded focus:ring-amber-500" defaultChecked />
                <span className="text-sm text-gray-700">Receive proactive disruption alerts via WhatsApp</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 text-amber-600 border-gray-300 rounded focus:ring-amber-500" defaultChecked />
                <span className="text-sm text-gray-700">Send weekly travel & savings summary</span>
              </label>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button 
            onClick={handleSave}
            disabled={saving}
            className="bg-amber-500 text-[#1A237E] px-8 py-2.5 rounded-lg font-bold hover:bg-amber-400 transition shadow-md flex items-center gap-2 disabled:opacity-50"
          >
            <Save size={18} />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
