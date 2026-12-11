import { useState } from 'react';
import { Bell, Check, Folder, RotateCcw, Save, Settings2, SlidersHorizontal, UserRound } from 'lucide-react';

const STORAGE_KEY = 'clerkSettings';
const defaults = {
  issueType: 'Normal Issue', autoSlip: true, slipFormat: 'BDU-{YYYY}-{###}', issuePageSize: '20',
  documentType: 'Issue Slip', fileFormat: '{TYPE}-{YYYYMMDD}-{###}', transactionView: 'All Transactions',
  confirmSave: true, transactionPageSize: '20', email: true, requestUpdates: true, dailySummary: false,
  language: 'English', dateFormat: 'DD/MM/YYYY',
};

const selectOptions = {
  issueType: ['Normal Issue', 'Urgent Issue', 'Return Issue'],
  slipFormat: ['BDU-{YYYY}-{###}', 'ISS-{YYYY}-{####}'],
  issuePageSize: ['10', '20', '50'],
  documentType: ['Issue Slip', 'Transaction File', 'Return Note', 'Reference Document'],
  fileFormat: ['{TYPE}-{YYYYMMDD}-{###}', 'BDU-{TYPE}-{###}'],
  transactionView: ['All Transactions', 'My Assigned Records', 'Recent Issues'],
  transactionPageSize: ['10', '20', '50'],
  language: ['English', 'Amharic'],
  dateFormat: ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'],
};

function readSettings() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return Object.keys(defaults).reduce((result, key) => ({ ...result, [key]: typeof stored[key] === typeof defaults[key] ? stored[key] : defaults[key] }), {});
  } catch {
    return { ...defaults };
  }
}

function Toggle({ label, description, value, onChange }) {
  return <div className="flex items-center justify-between gap-5 border-b border-slate-100 py-4 last:border-0"><span className="min-w-0"><b className="block text-xs text-slate-800">{label}</b><small className="mt-0.5 block text-[11px] leading-4 text-slate-500">{description}</small></span><button type="button" role="switch" aria-label={label} aria-checked={value} onClick={onChange} className={`relative h-6 w-11 shrink-0 rounded-full transition ${value ? 'bg-emerald-700' : 'bg-slate-300'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${value ? 'left-[22px]' : 'left-0.5'}`} /></button></div>;
}

function SelectField({ label, description, value, onChange, options }) {
  return <label className="flex items-center justify-between gap-4 border-b border-slate-100 py-4 text-xs last:border-0"><span className="min-w-0"><b className="block text-slate-800">{label}</b><small className="mt-0.5 block text-[11px] leading-4 text-slate-500">{description}</small></span><select value={value} onChange={onChange} className="h-10 w-44 shrink-0 rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-48">{options.map((option) => <option key={option} value={option}>{option}</option>)}</select></label>;
}

function Card({ title, Icon, children }) {
  return <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><h2 className="flex items-center gap-2 border-b border-slate-100 pb-4 text-base font-extrabold text-slate-900"><Icon className="h-5 w-5 text-emerald-700" />{title}</h2><div className="mt-2">{children}</div></section>;
}

export default function ClerkSettingsView() {
  const [settings, setSettings] = useState(readSettings);
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState('');

  const update = (key) => (event) => {
    setSaved(false);
    setNotice('');
    setSettings((current) => ({ ...current, [key]: event.target.value }));
  };
  const toggle = (key) => () => {
    setSaved(false);
    setNotice('');
    setSettings((current) => ({ ...current, [key]: !current[key] }));
  };
  const save = (event) => {
    event.preventDefault();
    if (settings.confirmSave && !window.confirm('Save these Clerk preferences on this device?')) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    window.dispatchEvent(new Event('bdu:clerk-settings-updated'));
    setSaved(true);
    setNotice('Preferences saved on this device.');
  };
  const reset = () => {
    if (!window.confirm('Restore the default Clerk preferences?')) return;
    localStorage.removeItem(STORAGE_KEY);
    setSettings({ ...defaults });
    setSaved(false);
    setNotice('Default preferences restored on this device.');
  };

  return <form onSubmit={save} className="min-h-[calc(100vh-72px)] bg-[#f8fbff] p-4 sm:p-6 lg:p-8"><div className="mx-auto w-full max-w-[1400px]"><div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-blue-700">Clerk workspace <span className="px-1 text-slate-400">›</span> Preferences</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#102b50]">Settings</h1><p className="mt-1 text-sm text-slate-500">Manage your local issue, document, transaction, and notification preferences.</p></div><div className="flex items-center gap-2">{saved && <span className="flex items-center gap-1 text-xs font-bold text-emerald-700"><Check className="h-4 w-4" />Saved</span>}<button type="button" onClick={reset} className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-xs font-bold text-slate-600 hover:bg-slate-50"><RotateCcw className="h-4 w-4" />Reset defaults</button></div></div>{notice && <p role="status" className="mb-5 rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700">{notice}</p>}<div className="grid gap-5 xl:grid-cols-2"><Card title="Issue Settings" Icon={Settings2}><SelectField label="Default Issue Type" description="Select default issue type" value={settings.issueType} onChange={update('issueType')} options={selectOptions.issueType} /><Toggle label="Auto Generate Issue Slip" description="Automatically generate slip number" value={settings.autoSlip} onChange={toggle('autoSlip')} /><SelectField label="Slip Number Format" description="Format for issue slip numbering" value={settings.slipFormat} onChange={update('slipFormat')} options={selectOptions.slipFormat} /><SelectField label="Items Per Page" description="Number of records to display" value={settings.issuePageSize} onChange={update('issuePageSize')} options={selectOptions.issuePageSize} /></Card><Card title="Document Settings" Icon={Folder}><SelectField label="Default Document Type" description="Default type for new documents" value={settings.documentType} onChange={update('documentType')} options={selectOptions.documentType} /><SelectField label="File Naming Format" description="Format for uploaded files" value={settings.fileFormat} onChange={update('fileFormat')} options={selectOptions.fileFormat} /><div className="flex items-center justify-between border-b border-slate-100 py-4 text-xs"><span><b className="block text-slate-800">Allowed File Types</b><small className="mt-0.5 block text-[11px] text-slate-500">Safe formats accepted by the workspace</small></span><b className="text-xs text-slate-700">PDF, JPG, PNG, DOCX</b></div><div className="flex items-center justify-between py-4 text-xs"><span><b className="block text-slate-800">Maximum File Size</b><small className="mt-0.5 block text-[11px] text-slate-500">Upload limit enforced by the server</small></span><b className="text-xs text-slate-700">10 MB</b></div></Card><Card title="Transaction Settings" Icon={SlidersHorizontal}><SelectField label="Default View" description="Default page on transactions" value={settings.transactionView} onChange={update('transactionView')} options={selectOptions.transactionView} /><Toggle label="Confirm Before Save" description="Ask for confirmation before saving" value={settings.confirmSave} onChange={toggle('confirmSave')} /><SelectField label="Items Per Page" description="Number of records to display" value={settings.transactionPageSize} onChange={update('transactionPageSize')} options={selectOptions.transactionPageSize} /></Card><Card title="Notification Settings" Icon={Bell}><Toggle label="Email Notifications" description="Receive email notifications" value={settings.email} onChange={toggle('email')} /><Toggle label="Request Updates" description="Notify for request status changes" value={settings.requestUpdates} onChange={toggle('requestUpdates')} /><Toggle label="Daily Summary" description="Receive daily summary email" value={settings.dailySummary} onChange={toggle('dailySummary')} /></Card><Card title="Display Preferences" Icon={UserRound}><SelectField label="Language" description="Language for Clerk workspace labels" value={settings.language} onChange={update('language')} options={selectOptions.language} /><SelectField label="Date Format" description="How dates appear in Clerk views" value={settings.dateFormat} onChange={update('dateFormat')} options={selectOptions.dateFormat} /></Card></div><div className="mt-6 flex justify-end border-t border-slate-200 pt-5"><button type="submit" className="inline-flex h-11 items-center gap-2 rounded-md bg-blue-700 px-5 text-sm font-bold text-white shadow-sm hover:bg-blue-800"><Save className="h-4 w-4" />Save preferences</button></div></div></form>;
}
