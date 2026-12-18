import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, FileText, RefreshCw, Search, Upload } from 'lucide-react';
import documentService from '../../services/documentService';
import { downloadBlob } from '../../utils/download';

const formatSize = (bytes) => bytes ? `${Math.ceil(bytes / 1024)} KB` : '-';

export default function ClerkDocumentsFilesView() {
  const [documents, setDocuments] = useState([]);
  const [query, setQuery] = useState('');
  const [referenceId, setReferenceId] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError('');
    try { const response = await documentService.getMyDocuments(); setDocuments(response.data.data || []); } catch (requestError) { setError(requestError.response?.data?.message || 'Unable to load saved documents.'); } finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => { void loadDocuments(); }, 0); return () => window.clearTimeout(timer); }, [loadDocuments]);

  const visible = useMemo(() => documents.filter((document) => `${document.fileName} ${document.originalName} ${document.documentNumber} ${document.fileType}`.toLowerCase().includes(query.toLowerCase())), [documents, query]);
  const uploadFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('document', file);
    formData.append('referenceModel', 'StockTransaction');
    if (!referenceId.trim()) { const enteredReference = window.prompt('Enter the related request or transaction ID.'); if (!enteredReference?.trim()) { setError('A request or transaction reference is required.'); return; } setReferenceId(enteredReference.trim()); formData.append('referenceId', enteredReference.trim()); } else formData.append('referenceId', referenceId.trim());
    setUploading(true); setNotice(''); setError('');
    try { await documentService.uploadDocument(formData); setNotice('Document uploaded successfully.'); await loadDocuments(); } catch (requestError) { setError(requestError.response?.data?.message || 'The document could not be uploaded.'); } finally { setUploading(false); event.target.value = ''; }
  };
  const download = async (document) => {
    try {
      const response = await documentService.downloadDocument(document._id);
      downloadBlob(response.data, document.originalName || document.fileName);
    } catch (requestError) { setError(requestError.response?.data?.message || 'The document could not be downloaded.'); }
  };

  return <div className="w-full min-w-0 space-y-4">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-[10px] font-bold text-blue-700">Clerk workspace / Documents &amp; Files</p>
        <h2 className="mt-1 text-2xl font-extrabold text-[#102b50]">Documents &amp; Files</h2>
        <p className="mt-1 text-[11px] text-slate-500">Secure metadata and files associated with completed workflow records.</p>
      </div>
      <button type="button" onClick={() => void loadDocuments()} disabled={loading} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50">
        <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        Refresh
      </button>
    </header>
    {notice && <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-[10px] font-semibold text-emerald-700">{notice}</p>}{error && <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-[10px] font-semibold text-rose-700">{error}</p>}<section className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><label className="min-w-[240px] flex-1 text-[10px] font-bold">Search saved documents<div className="relative mt-1.5"><Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="File name, document number, or type" className="h-9 w-full rounded-md border border-slate-200 pl-8 pr-3 text-[10px]" /></div></label><label className="flex cursor-pointer items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-[10px] font-bold text-white"><Upload className="h-3.5 w-3.5" />{uploading ? 'Uploading...' : 'Upload file'}<input type="file" onChange={uploadFile} disabled={uploading} className="hidden" accept=".pdf,.jpg,.jpeg,.png,.txt,.xlsx,.docx" /></label></section>{loading ? <div className="rounded-lg border border-slate-200 bg-white py-16 text-center text-xs text-slate-500">Loading saved documents...</div> : visible.length === 0 ? <div className="rounded-lg border border-slate-200 bg-white py-16 text-center text-xs text-slate-500"><FileText className="mx-auto mb-2 h-7 w-7 text-slate-300" />No saved documents match your search.</div> : <section className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm"><table className="w-full min-w-[760px] text-left text-[10px]"><thead className="border-b border-slate-100 text-slate-500"><tr>{['Document', 'Number', 'Type', 'Uploaded By', 'Date', 'Size', 'Action'].map((heading) => <th key={heading} className="px-4 py-3 font-extrabold">{heading}</th>)}</tr></thead><tbody>{visible.map((document) => <tr key={document._id} className="border-b border-slate-100"><td className="px-4 py-3 font-semibold">{document.originalName || document.fileName}</td><td className="px-4 py-3 text-slate-600">{document.documentNumber || '-'}</td><td className="px-4 py-3 text-slate-600">{document.fileType || 'Document'}</td><td className="px-4 py-3 text-slate-600">{document.uploadedBy?.name || 'You'}</td><td className="px-4 py-3 text-slate-600">{new Date(document.createdAt || document.uploadDate).toLocaleString()}</td><td className="px-4 py-3 text-slate-600">{formatSize(document.fileSize)}</td><td className="px-4 py-3"><button type="button" onClick={() => void download(document)} className="flex items-center gap-1 rounded border border-blue-200 px-2 py-1 font-bold text-blue-700"><Download className="h-3.5 w-3.5" />Download</button></td></tr>)}</tbody></table></section>}</div>;
}
