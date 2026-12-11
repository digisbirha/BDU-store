import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { useDarkMode } from '../hooks/useDarkMode';
import SharedHeader from '../components/SharedHeader';
import NewsletterSignup from '../components/NewsletterSignup';
import bduLogo from '../assets/logo.png';

const Contact = () => {
  const { darkMode } = useDarkMode();
  const [searchParams] = useSearchParams();
  const source = searchParams.get('source') === 'Login' ? 'Login' : 'Contact';
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    department: '',
    employeeId: '',
    supervisorName: '',
    usernamePreference: '',
    sex: '',
    phone: '',
    requestedRole: '',
    subject: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');
  const [submitStatus, setSubmitStatus] = useState('');
  const [requestReference, setRequestReference] = useState('');
  const [deliveryStatus, setDeliveryStatus] = useState(null);
  const [systemStatus, setSystemStatus] = useState('checking');
  const [priority, setPriority] = useState('Normal');

  const checkSystemStatus = async () => {
    setSystemStatus('checking');
    try {
      const response = await api.get('/health');
      setSystemStatus(response.data.status === 'ok' ? 'connected' : 'degraded');
    } catch {
      setSystemStatus('offline');
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      checkSystemStatus();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const requiredFields = source === 'Login'
      ? ['name', 'email', 'department', 'employeeId', 'usernamePreference', 'sex', 'phone', 'requestedRole', 'message']
      : ['name', 'email', 'subject', 'message'];
    if (requiredFields.some((field) => !formData[field].trim())) {
      setSubmitMessage(source === 'Login'
        ? 'Department, employee ID, username preference, sex, phone number, and requested role are required for account activation.'
        : 'Please fill in all fields');
      return;
    }
    
    setIsSubmitting(true);
    setSubmitMessage('');
    setSubmitStatus('');
    setRequestReference('');
    setDeliveryStatus(null);
    try {
      const response = await api.post('/support', { ...formData, subject: formData.subject || 'Account activation request', source, priority });
      setSubmitMessage(response.data.message || 'Your request was saved successfully.');
      setSubmitStatus('success');
      setRequestReference(response.data.data?.id || '');
      setDeliveryStatus(response.data.data?.delivery || null);
      setFormData({ name: '', email: '', department: '', employeeId: '', supervisorName: '', usernamePreference: '', sex: '', phone: '', requestedRole: '', subject: '', message: '' });
      setPriority('Normal');
    } catch (error) {
      setSubmitMessage(error.response?.data?.message || 'We could not send your request. Please try again.');
      setSubmitStatus('error');
      setDeliveryStatus(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`public-page min-h-screen ${darkMode ? 'bg-[#07111f] text-white' : 'bg-[#f5faff] text-slate-900'}`}>
      <SharedHeader />

      <div className="px-8 py-12">
        <div className="max-w-7xl mx-auto space-y-10">
          
          {/* Contact Info Header Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className={`${darkMode ? 'bg-[#0d1f35] border-[#416581]' : 'bg-slate-100 border-slate-300'} border p-5 rounded-xl flex items-center gap-4`}>
              <div className={`p-3 ${darkMode ? 'bg-[#5aaee8]/15 text-[#8dccf2]' : 'bg-blue-100 text-blue-600'} rounded-lg text-xl`}>📍</div>
              <div>
                <p className={`text-xs ${darkMode ? 'text-[#8dccf2]' : 'text-slate-600'}`}>Visit Us</p>
                <p className={`text-sm font-semibold ${darkMode ? 'text-white' : 'text-slate-900'}`}>Bahir Dar University, Ethiopia</p>
              </div>
            </div>
            <div className={`${darkMode ? 'bg-[#0d1f35] border-[#416581]' : 'bg-slate-100 border-slate-300'} border p-5 rounded-xl flex items-center gap-4`}>
              <div className={`p-3 ${darkMode ? 'bg-[#d4af37]/15 text-[#f0d778]' : 'bg-emerald-100 text-emerald-600'} rounded-lg text-xl`}>📞</div>
              <div>
                <p className={`text-xs ${darkMode ? 'text-[#8dccf2]' : 'text-slate-600'}`}>Call Us</p>
                <a href="tel:+251583209653" className={`text-sm font-semibold hover:underline ${darkMode ? 'text-white' : 'text-slate-900'}`}>+251 58 320 9653</a>
              </div>
            </div>
            <div className={`${darkMode ? 'bg-[#0d1f35] border-[#416581]' : 'bg-slate-100 border-slate-300'} border p-5 rounded-xl flex items-center gap-4`}>
              <div className={`p-3 ${darkMode ? 'bg-[#d4af37]/15 text-[#f0d778]' : 'bg-purple-100 text-purple-600'} rounded-lg text-xl`}>✉️</div>
              <div>
                <p className={`text-xs ${darkMode ? 'text-[#8dccf2]' : 'text-slate-600'}`}>Email Us</p>
                <a href="mailto:it.support@bdu.edu.et" className={`text-sm font-semibold hover:underline ${darkMode ? 'text-white' : 'text-slate-900'}`}>it.support@bdu.edu.et</a>
              </div>
            </div>
            <div className={`${darkMode ? 'bg-[#0d1f35] border-[#416581]' : 'bg-slate-100 border-slate-300'} border p-5 rounded-xl flex items-center gap-4`}>
              <div className={`p-3 ${darkMode ? 'bg-[#d4af37]/15 text-[#f0d778]' : 'bg-amber-100 text-amber-600'} rounded-lg text-xl`}>💬</div>
              <div>
                <p className={`text-xs ${darkMode ? 'text-[#8dccf2]' : 'text-slate-600'}`}>Live Chat</p>
                <p className={`text-sm font-semibold ${darkMode ? 'text-white' : 'text-slate-900'}`}>Support requests are logged by the system</p>
              </div>
            </div>
          </div>

          {/* Contact Form & Map Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Message Form */}
            <div className={`${darkMode ? 'bg-[#0d1f35] border-[#416581]' : 'bg-slate-50 border-slate-300'} border p-8 rounded-2xl space-y-6`}>
              <h2 className={`text-xl font-bold flex items-center gap-2 ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                <span className="text-blue-500 text-lg">📤</span> {source === 'Login' ? 'Request BDU Smart Store Account Activation' : 'Contact the System Administrator'}
              </h2>
              <p className={`text-sm ${darkMode ? 'text-[#a7c9e3]' : 'text-slate-600'}`}>
                {source === 'Login'
                  ? 'Complete this official BDU Smart Store request so the System Administrator can verify and activate your account.'
                  : 'Send a message to the BDU Smart Store management team. Your request will be logged for follow-up.'}
              </p>
              
              <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className={`text-xs font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    Full name
                    <input type="text" name="name" placeholder="Your name" value={formData.name} onChange={handleInputChange} className={`mt-1.5 w-full ${darkMode ? 'bg-slate-800/50 border-slate-700/60 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'} border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500`} required />
                  </label>
                  <label className={`text-xs font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    Email address
                    <input type="email" name="email" placeholder="you@example.com" value={formData.email} onChange={handleInputChange} className={`mt-1.5 w-full ${darkMode ? 'bg-slate-800/50 border-slate-700/60 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'} border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500`} required />
                  </label>
                </div>

                {source === 'Login' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className={`text-xs font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      Department
                      <input type="text" name="department" placeholder="Your department or college" value={formData.department} onChange={handleInputChange} className={`mt-1.5 w-full ${darkMode ? 'bg-slate-800/50 border-slate-700/60 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'} border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500`} required />
                    </label>
                    <label className={`text-xs font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      BDU employee ID
                      <input type="text" name="employeeId" placeholder="Enter your BDU employee ID" value={formData.employeeId} onChange={handleInputChange} className={`mt-1.5 w-full ${darkMode ? 'bg-slate-800/50 border-slate-700/60 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'} border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500`} required />
                    </label>
                    <label className={`text-xs font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      Preferred username
                      <input type="text" name="usernamePreference" placeholder="e.g. abebe.kebede" value={formData.usernamePreference} onChange={handleInputChange} className={`mt-1.5 w-full ${darkMode ? 'bg-slate-800/50 border-slate-700/60 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'} border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500`} required />
                    </label>
                    <label className={`text-xs font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      Sex
                      <select name="sex" value={formData.sex} onChange={handleInputChange} className={`mt-1.5 w-full rounded-lg border px-4 py-2.5 text-sm ${darkMode ? 'border-slate-700 bg-slate-800 text-white' : 'border-slate-300 bg-white text-slate-900'}`} required>
                        <option value="">Select sex</option>
                        <option value="Female">Female</option>
                        <option value="Male">Male</option>
                        <option value="Other">Other</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                      </select>
                    </label>
                    <label className={`text-xs font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      Phone number
                      <input type="tel" name="phone" placeholder="Your phone number" value={formData.phone} onChange={handleInputChange} className={`mt-1.5 w-full ${darkMode ? 'bg-slate-800/50 border-slate-700/60 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'} border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500`} required />
                    </label>
                    <label className={`text-xs font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      Requested system role
                      <select name="requestedRole" value={formData.requestedRole} onChange={handleInputChange} className={`mt-1.5 w-full rounded-lg border px-4 py-2.5 text-sm ${darkMode ? 'border-slate-700 bg-slate-800 text-white' : 'border-slate-300 bg-white text-slate-900'}`} required>
                        <option value="">Select requested role</option>
                        <option value="Requester">Requester</option>
                        <option value="Storekeeper">Storekeeper</option>
                        <option value="Head">Department Head</option>
                        <option value="Property Admin">Property Administrator</option>
                        <option value="Admin">System Administrator</option>
                      </select>
                    </label>
                  </div>
                )}

                {source !== 'Login' && <label className={`block text-xs font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  Subject
                  <input type="text" name="subject" placeholder="What do you need help with?" value={formData.subject} onChange={handleInputChange} className={`mt-1.5 w-full ${darkMode ? 'bg-slate-800/50 border-slate-700/60 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'} border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500`} required />
                </label>}

                <label className={`block text-xs font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  Message
                  <textarea rows="4" name="message" placeholder="Describe the issue or request" value={formData.message} onChange={handleInputChange} className={`mt-1.5 w-full ${darkMode ? 'bg-slate-800/50 border-slate-700/60 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'} border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500`} required />
                </label>

                <label className={`block text-xs font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  Priority
                  <select name="priority" value={priority} onChange={(event) => setPriority(event.target.value)} className={`mt-1.5 w-full rounded-lg border px-4 py-2.5 text-sm ${darkMode ? 'border-slate-700 bg-slate-800 text-white' : 'border-slate-300 bg-white text-slate-900'}`}>
                    <option value="Normal">Normal support</option>
                    <option value="Urgent">Urgent operational issue</option>
                  </select>
                </label>

                {submitMessage && (
                  <div role="status" className={`p-3 rounded-lg text-sm ${submitStatus === 'success' ? (darkMode ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700') : (darkMode ? 'bg-red-500/20 text-red-400' : 'bg-red-100 text-red-700')}`}>
                    {submitMessage}
                    {requestReference && <span className="mt-1 block text-xs">Reference: {requestReference}</span>}
                  </div>
                )}
                {submitStatus === 'success' && deliveryStatus && <section className={`rounded-lg border p-3 ${darkMode ? 'border-slate-700 bg-slate-900/60' : 'border-slate-200 bg-white'}`} aria-label="Notification delivery status"><div className="flex items-center justify-between gap-3"><p className={`text-xs font-bold ${darkMode ? 'text-white' : 'text-slate-800'}`}>Team notifications</p><span className={`text-[10px] font-semibold ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Ticket saved</span></div><div className="mt-2 grid gap-2 sm:grid-cols-3">{[['email', 'Email'], ['sms', 'SMS'], ['telegram', 'Telegram']].map(([key, label]) => { const result = deliveryStatus[key]; const sent = result?.status === 'sent'; const pending = result?.status === 'not_configured'; const stateClass = sent ? darkMode ? 'bg-emerald-900/40 text-emerald-300' : 'bg-emerald-50 text-emerald-800' : pending ? darkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-50 text-slate-700' : darkMode ? 'bg-amber-900/30 text-amber-300' : 'bg-amber-50 text-amber-800'; return <div key={key} className={`rounded-md p-2 ${stateClass}`}><p className="text-[10px] font-bold">{label}: {sent ? 'Sent' : pending ? 'Not configured' : 'Failed'}</p><p className={`mt-1 break-words text-[9px] leading-4 ${darkMode ? 'opacity-80' : 'opacity-75'}`}>{result?.recipient || result?.detail || 'No delivery status returned.'}</p></div>; })}</div></section>}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold px-6 py-3 rounded-lg text-sm flex items-center gap-2 transition-all shadow-md shadow-blue-600/30"
                >
                  {isSubmitting ? 'Submitting...' : source === 'Login' ? 'Submit Activation Request' : 'Send Message'} <span>📨</span>
                </button>
              </form>
              <div className={`flex items-center justify-between gap-3 border-t pt-4 text-xs ${darkMode ? 'border-[#294967] text-[#a7c9e3]' : 'border-slate-200 text-slate-600'}`}>
                <span>Connection: {systemStatus === 'connected' ? 'Support API connected' : systemStatus === 'degraded' ? 'Database degraded' : systemStatus === 'offline' ? 'API unavailable' : 'Checking API'}</span>
                <button type="button" onClick={checkSystemStatus} className="font-semibold text-blue-600 hover:underline">Check again</button>
              </div>
            </div>

            {/* GPS Location Section */}
            <div className={`${darkMode ? 'bg-[#0d1f35] border-[#416581]' : 'bg-slate-50 border-slate-300'} border p-6 rounded-2xl flex flex-col justify-between space-y-4`}>
              <h2 className={`text-xl font-bold flex items-center gap-2 ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                <span className="text-blue-500 text-lg">📍</span> Find Us
              </h2>

              <div className={`${darkMode ? 'border-[#294967] bg-[#07111f]/70' : 'border-blue-100 bg-white'} rounded-xl border px-4 py-3`}>
                <p className={`text-sm font-semibold ${darkMode ? 'text-white' : 'text-[#003366]'}`}>Bahir Dar University</p>
                <p className={`mt-1 text-xs ${darkMode ? 'text-[#a7c9e3]' : 'text-slate-600'}`}>Bahir Dar, Amhara, Ethiopia</p>
                <p className={`mt-1 font-mono text-[11px] ${darkMode ? 'text-[#8dccf2]' : 'text-blue-700'}`}>11.575° N, 37.361° E</p>
              </div>
              
              <div className={`w-full h-72 ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-200 border-slate-300'} rounded-xl overflow-hidden relative border`}>
                <iframe
                  title="Bahir Dar University location map"
                  src="https://www.openstreetmap.org/export/embed.html?bbox=37.345%2C11.565%2C37.378%2C11.585&layer=mapnik&marker=11.575%2C37.361"
                  className="h-full w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <a
                  href="https://www.google.com/maps/dir/?api=1&destination=11.575,37.361"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex flex-1 items-center justify-center rounded-lg bg-[#003366] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0b4f8a]"
                >
                  Get directions
                </a>
                <a
                  href="https://www.openstreetmap.org/?mlat=11.575&mlon=37.361#map=15/11.575/37.361"
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex flex-1 items-center justify-center rounded-lg border px-4 py-2 text-sm font-semibold transition ${darkMode ? 'border-[#5aaee8]/60 text-[#8dccf2] hover:border-[#d4af37] hover:bg-[#003366]/40' : 'border-[#5aaee8]/60 text-[#003366] hover:border-[#003366] hover:bg-[#eef5ff]'}`}
                >
                  Open GPS map
                </a>
              </div>

              <p className={`text-[10px] ${darkMode ? 'text-[#8dccf2]' : 'text-slate-500'}`}>
                Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline hover:text-[#d4af37]">OpenStreetMap contributors</a>
              </p>

              <div className={`flex items-center justify-between text-xs ${darkMode ? 'text-[#a7c9e3] border-[#294967]' : 'text-slate-600 border-slate-300'} pt-2 border-t`}>
                <span>Connect With Us on Social Media</span>
                <div className={`flex gap-3 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  <a href="https://www.facebook.com/bduethiopia" target="_blank" rel="noreferrer" className={darkMode ? 'hover:text-blue-400' : 'hover:text-blue-600'}>Facebook</a>
                  <a href="https://t.me/" target="_blank" rel="noreferrer" className={darkMode ? 'hover:text-blue-400' : 'hover:text-blue-600'}>Telegram</a>
                  <a href="https://et.linkedin.com/school/bduethiopia/" target="_blank" rel="noreferrer" className={darkMode ? 'hover:text-blue-400' : 'hover:text-blue-600'}>LinkedIn</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <footer id="contact" className="border-t border-[#d4af37]/40 bg-[#003366] py-12 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-blue-200">
                  <img src={bduLogo} alt="Bahir Dar University logo" className="h-full w-full object-cover" />
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">BDU Smart Store</p>
                  <p className="text-gray-300 text-xs">Management System</p>
                </div>
              </div>
              <p className="text-gray-300 text-sm">Empowering university store operations through smart technology.</p>
              <div className="flex gap-4 mt-4">
                <a href="https://www.facebook.com/bduethiopia" target="_blank" rel="noreferrer" aria-label="Facebook" className="text-gray-300 hover:text-[#d4af37]">f</a>
                <a href="https://www.twitter.com/bdueduet" target="_blank" rel="noreferrer" aria-label="X" className="text-gray-300 hover:text-[#d4af37]">𝕏</a>
                <a href="https://et.linkedin.com/school/bduethiopia/" target="_blank" rel="noreferrer" aria-label="LinkedIn" className="text-gray-300 hover:text-[#d4af37]">in</a>
                <a href="https://www.youtube.com/" target="_blank" rel="noreferrer" aria-label="YouTube" className="text-gray-300 hover:text-[#d4af37]">▶</a>
              </div>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Quick Links</h4>
              <ul className={`space-y-2 text-sm ${darkMode ? 'text-gray-300' : 'text-slate-700'}`}>
                <li><Link to="/" className="text-gray-300 hover:text-[#d4af37]">Home</Link></li>
                <li><Link to="/about" className="text-gray-300 hover:text-[#d4af37]">About Us</Link></li>
                <li><Link to="/features" className="text-gray-300 hover:text-[#d4af37]">Features</Link></li>
                <li><Link to="/how-it-works" className="text-gray-300 hover:text-[#d4af37]">How It Works</Link></li>
                <li><Link to="/contact" className="text-gray-300 hover:text-[#d4af37]">Contact Us</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">User Roles</h4>
              <ul className={`space-y-2 text-sm ${darkMode ? 'text-gray-300' : 'text-slate-700'}`}>
                <li><Link to="/login" className="text-gray-300 hover:text-[#d4af37]">Storekeeper</Link></li>
                <li><Link to="/login" className="text-gray-300 hover:text-[#d4af37]">Clerk</Link></li>
                <li><Link to="/login" className="text-gray-300 hover:text-[#d4af37]">Property Administrator</Link></li>
                <li><Link to="/login" className="text-gray-300 hover:text-[#d4af37]">Admin</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Contact Info</h4>
              <ul className="space-y-2 text-sm mb-6 text-gray-300">
                <li>📍 Bahir Dar University, Bahir Dar, Ethiopia</li>
                <li>📞 +251 58 320 9653</li>
                <li>📧 it.support@bdu.edu.et</li>
              </ul>
              <NewsletterSignup darkMode={darkMode} />
            </div>
          </div>

          <div className="border-t border-[#d4af37]/30 pt-8">
            <div className="flex flex-col md:flex-row justify-between items-center text-sm text-gray-300">
              <p>© 2026 Bahir Dar University Smart Store Management System. All rights reserved.</p>
              <div className="flex gap-6 mt-4 md:mt-0">
                <Link to="/contact" className="hover:text-[#d4af37]">Privacy Policy</Link>
                <Link to="/contact" className="hover:text-[#d4af37]">Terms of Service</Link>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Contact;