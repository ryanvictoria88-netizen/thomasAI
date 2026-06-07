import React, { useState } from 'react'

const App: React.FC = () => {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('loading')
    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      if (response.ok) {
        setStatus('success')
        setMessage("You're on the list! We'll be in touch soon.")
        setEmail('')
      } else {
        const data = await response.json()
        setStatus('error')
        setMessage(data.error || 'Something went wrong. Please try again.')
      }
    } catch (err) {
      setStatus('error')
      setMessage('Failed to connect to the server.')
    }
  }

  return (
    <div className="min-h-screen bg-[#ECEFF1] text-[#1A237E] font-sans">
      {/* Header */}
      <header className="bg-[#1A237E] text-white py-4 px-6 md:px-12 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-amber-500 rounded-md flex items-center justify-center font-bold text-[#1A237E]">T</div>
          <span className="text-xl font-bold">Thomas <span className="text-[#FF8F00]">AI</span></span>
        </div>
        <nav className="hidden md:flex space-x-8 font-medium">
          <a href="#features" className="hover:text-amber-400 transition">Features</a>
          <a href="#pricing" className="hover:text-amber-400 transition">Pricing</a>
          <a href="#about" className="hover:text-amber-400 transition">About</a>
        </nav>
        <a href="#waitlist" className="bg-[#FF8F00] text-[#1A237E] px-5 py-2 rounded-lg font-bold hover:bg-amber-400 transition shadow-lg">
          Join the Waitlist →
        </a>
      </header>

      {/* Hero Section */}
      <section className="bg-[#1A237E] text-white pt-20 pb-32 px-6 md:px-12 relative overflow-hidden">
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
              <a href="#waitlist" className="bg-[#FF8F00] text-[#1A237E] px-8 py-4 rounded-xl font-bold text-lg hover:bg-amber-400 transition shadow-xl text-center">
                Get Early Access
              </a>
              <div className="flex items-center gap-2 text-blue-200">
                <span className="flex -space-x-2">
                  {[1, 2, 3].map(i => (
                    <div key={i} className={`w-8 h-8 rounded-full border-2 border-[#1A237E] bg-blue-400`} />
                  ))}
                </span>
                <span className="text-sm">Join 500+ commuters</span>
              </div>
            </div>
          </div>
          <div className="flex-1 relative">
            <div className="bg-[#004D40] rounded-3xl p-2 shadow-2xl border-4 border-gray-800 max-w-[320px] mx-auto transform rotate-2">
              <div className="bg-[#075E54] text-white p-3 rounded-t-2xl flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center font-bold">T</div>
                  <div>
                    <div className="text-sm font-bold">Thomas AI</div>
                    <div className="text-[10px] opacity-80">online</div>
                  </div>
                </div>
              </div>
              <div className="bg-[#E5DDD5] h-[400px] p-4 flex flex-col gap-3 overflow-hidden font-sans">
                <div className="bg-white p-3 rounded-lg rounded-tl-none self-start max-w-[80%] text-xs shadow-sm text-gray-800">
                  Good morning! I've checked your journey to London today.
                </div>
                <div className="bg-[#DCF8C6] p-3 rounded-lg rounded-tr-none self-end max-w-[80%] text-xs shadow-sm text-gray-800">
                   🎉 Found a split-ticket! Saved you <span className="font-bold text-green-700">£12.40</span>. Want me to book it?
                </div>
                <div className="bg-white p-3 rounded-lg rounded-tl-none self-start max-w-[80%] text-xs shadow-sm text-gray-800">
                  Your train is delayed by 18 mins. Don't worry, I've already started filing your refund claim! 🚀
                </div>
              </div>
            </div>
            {/* Savings Badge */}
            <div className="absolute -bottom-6 -left-6 md:left-0 bg-[#00C853] text-white p-4 rounded-full w-32 h-32 flex flex-col items-center justify-center text-center shadow-xl transform -rotate-12 border-4 border-white">
              <span className="text-[10px] uppercase font-bold">Avg.</span>
              <span className="text-xl font-black">£12.40</span>
              <span className="text-[10px] leading-tight">saved per journey</span>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6 md:px-12 max-w-6xl mx-auto">
        <h2 className="text-4xl font-bold text-center mb-16">Intelligence for every journey</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { title: 'Smart Split-Ticketing', desc: 'Find cheaper combinations for your journeys automatically.', icon: '💰' },
            { title: 'Auto Delay Repay', desc: 'Claims filed automatically on eligible delays. No forms, no fuss.', icon: '⚡' },
            { title: 'Live Train Tracking', desc: 'Track your train in real-time with proactive delay alerts.', icon: '📍' },
            { title: 'Expense Reports', desc: 'Download monthly summaries for easy work expenses.', icon: '📊' },
          ].map((f, i) => (
            <div key={i} className="bg-white p-8 rounded-2xl shadow-md hover:shadow-xl transition transform hover:-translate-y-1">
              <div className="text-4xl mb-4">{f.icon}</div>
              <h3 className="text-xl font-bold mb-3">{f.title}</h3>
              <p className="text-gray-600 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust Signals */}
      <section className="bg-white py-16 px-6 md:px-12 border-y border-gray-100">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-12">
          <div className="text-center md:text-left">
            <h3 className="text-2xl font-bold mb-2">Automated Delay Repay</h3>
            <p className="text-gray-500">Working with all major UK Train Operating Companies</p>
          </div>
          <div className="flex flex-wrap justify-center gap-8 opacity-40 grayscale contrast-125">
             <span className="text-xl font-black italic">GWR</span>
             <span className="text-xl font-black italic">AVANTI</span>
             <span className="text-xl font-black italic">LNER</span>
             <span className="text-xl font-black italic">CROSSCOUNTRY</span>
          </div>
        </div>
      </section>

      {/* Pricing/Comparison */}
      <section id="pricing" className="py-24 px-6 md:px-12 max-w-4xl mx-auto">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row">
          <div className="flex-1 p-10 border-b md:border-b-0 md:border-r border-gray-100">
            <h3 className="text-2xl font-bold mb-6">Thomas AI <span className="text-gray-400">FREE</span></h3>
            <ul className="space-y-4 mb-10">
              <li className="flex items-center gap-3">✅ <span>Smart Split-Ticketing</span></li>
              <li className="flex items-center gap-3">✅ <span>Delay Detection</span></li>
              <li className="flex items-center gap-3 text-gray-400 italic">❌ <span>Hands-Free Filing (10% fee)</span></li>
            </ul>
            <div className="text-4xl font-black mb-8">£0 <span className="text-lg font-normal text-gray-400">/ forever</span></div>
          </div>
          <div className="flex-1 p-10 bg-[#1A237E] text-white relative">
            <div className="absolute top-4 right-4 bg-[#FF8F00] text-[#1A237E] px-3 py-1 rounded-full text-xs font-bold uppercase">Must Popular</div>
            <h3 className="text-2xl font-bold mb-6 text-[#FF8F00]">Thomas AI PLUS</h3>
            <ul className="space-y-4 mb-10">
              <li className="flex items-center gap-3">✅ <span>Everything in Free</span></li>
              <li className="flex items-center gap-3">✅ <span>100% Hands-Free Filing</span></li>
              <li className="flex items-center gap-3">✅ <span>0% Success Fee</span></li>
              <li className="flex items-center gap-3">✅ <span>Proactive Disruption Alerts</span></li>
            </ul>
            <div className="text-4xl font-black mb-8">£6.99 <span className="text-lg font-normal text-blue-200">/ month</span></div>
          </div>
        </div>
      </section>

      {/* Waitlist Form */}
      <section id="waitlist" className="py-24 px-6 md:px-12 bg-[#FF8F00] text-[#1A237E]">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-black mb-6">Ready for stress-free travel?</h2>
          <p className="text-xl mb-10 font-medium opacity-90 text-[#1A237E]">
            Join the early access waitlist today and get your first month of <span className="underline">Thomas AI Plus</span> free when we launch.
          </p>
          
          {status === 'success' ? (
            <div className="bg-white p-8 rounded-2xl shadow-xl">
              <div className="text-5xl mb-4">🎉</div>
              <h3 className="text-2xl font-bold mb-2">You're in!</h3>
              <p className="text-gray-600">{message}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4">
              <input
                type="email"
                required
                placeholder="Enter your email address"
                className="flex-1 px-6 py-4 rounded-xl text-lg border-none focus:ring-4 focus:ring-amber-300 outline-none shadow-lg text-gray-900"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="bg-[#1A237E] text-white px-10 py-4 rounded-xl font-bold text-lg hover:bg-blue-900 transition shadow-xl disabled:opacity-50"
              >
                {status === 'loading' ? 'Joining...' : 'Get Early Access'}
              </button>
            </form>
          )}
          {status === 'error' && <p className="mt-4 text-red-700 font-bold">{message}</p>}
          <p className="mt-6 text-sm opacity-70">We respect your privacy. No spam, ever.</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12 px-6 md:px-12 text-center">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-center space-x-2 mb-8">
            <div className="w-6 h-6 bg-amber-500 rounded-md flex items-center justify-center font-bold text-[#1A237E] text-xs">T</div>
            <span className="text-lg font-bold text-white">Thomas AI</span>
          </div>
          <div className="flex justify-center gap-8 mb-8 text-sm">
            <a href="#" className="hover:text-white transition">Privacy Policy</a>
            <a href="#" className="hover:text-white transition">Terms of Service</a>
            <a href="#" className="hover:text-white transition">Contact Us</a>
          </div>
          <p className="text-xs">© 2026 Thomas AI. Smartly saving you money on the UK rail network.</p>
        </div>
      </footer>
    </div>
  )
}

export default App
