import React, { useEffect, useState } from 'react';
import { FolderLock, Upload, Download, Trash2, FileText } from 'lucide-react';
import { apiRequest, getToken } from '../api/client';

export default function DocumentsTab({ notify }) {
  const [docs, setDocs] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Prescription');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  async function load() {
    try {
      const res = await apiRequest('/api/documents');
      setDocs(res);
    } catch (err) {
      notify(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleUpload(e) {
    e.preventDefault();
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('category', category);
      fd.append('notes', notes);
      if (file) fd.append('file', file);
      await apiRequest('/api/documents', { method: 'POST', body: fd });
      setTitle('');
      setNotes('');
      setFile(null);
      await load();
      notify('Medical document stored securely');
    } catch (err) {
      notify(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload(doc) {
    try {
      const token = getToken();
      const res = await fetch(`/api/documents/${doc._id}/download`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Download restricted or failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalName || `${doc.title}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await apiRequest(`/api/documents/${id}`, { method: 'DELETE' });
      await load();
      notify('Document deleted');
    } catch (err) {
      notify(err.message);
    }
  }

  const categories = ['All', 'Prescription', 'Lab Report', 'Insurance', 'Discharge Summary', 'ID / Legal'];
  const filtered = categoryFilter === 'All' ? docs : docs.filter((d) => d.category === categoryFilter);

  return (
    <>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title"><FolderLock size={20} /> Privacy-Controlled Document Storage</h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Centralize prescriptions, lab reports, discharge summaries, and insurance cards for instant access during doctor visits.
            </p>
          </div>
          <div className="row-actions">
            {categories.map((cat) => (
              <button key={cat} className={`btn btn-sm ${categoryFilter === cat ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setCategoryFilter(cat)}>
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="item-list">
          {filtered.map((doc) => (
            <div key={doc._id} className="list-row">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <FileText size={16} />
                  <strong>{doc.title}</strong>
                  <span className="badge badge-info">{doc.category}</span>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  {doc.originalName} • Uploaded by {doc.uploadedBy} on {new Date(doc.uploadedAt).toLocaleDateString()}
                </div>
                {doc.notes && <div style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>{doc.notes}</div>}
              </div>
              <div className="row-actions">
                <button className="btn btn-primary btn-sm" onClick={() => handleDownload(doc)}>
                  <Download size={14} /> Download
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => handleDelete(doc._id)} aria-label="Delete document">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
          {!filtered.length && <p style={{ color: 'var(--text-muted)' }}>No documents in this category.</p>}
        </div>
      </div>

      <div className="card">
        <h3 className="card-title" style={{ marginBottom: '1rem' }}><Upload size={18} /> Upload New Document</h3>
        <form onSubmit={handleUpload} className="item-list">
          <div className="form-grid">
            <div className="field">
              <label>Document Title</label>
              <input className="input" placeholder="e.g. Cardiology ECG Report" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="field">
              <label>Category</label>
              <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option>Prescription</option>
                <option>Lab Report</option>
                <option>Insurance</option>
                <option>Discharge Summary</option>
                <option>ID / Legal</option>
              </select>
            </div>
            <div className="field">
              <label>Attach File (PDF / Image / Doc)</label>
              <input className="input" type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </div>
          </div>
          <div className="field">
            <label>Notes</label>
            <input className="input" placeholder="Summary notes for caregivers or doctor..." value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div>
            <button className="btn btn-primary" type="submit" disabled={uploading}>
              <Upload size={16} /> {uploading ? 'Uploading...' : 'Save Document'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
