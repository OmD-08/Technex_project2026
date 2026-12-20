import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FolderLock, Upload, Download, Trash2, FileText, Search,
  X, ShieldCheck, Calendar, UserCheck
} from 'lucide-react';
import { apiRequest, getToken } from '../api/client';

const CATEGORIES = ['All', 'Prescription', 'Lab Report', 'Insurance', 'Discharge Summary', 'ID / Legal'];

export default function DocumentsTab({ notify }) {
  const [docs, setDocs] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Prescription');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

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
    if (!title.trim()) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('category', category);
      fd.append('notes', notes.trim());
      if (file) fd.append('file', file);
      await apiRequest('/api/documents', { method: 'POST', body: fd });
      setTitle('');
      setNotes('');
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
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

  const counts = useMemo(() => {
    const map = { All: docs.length };
    CATEGORIES.slice(1).forEach((cat) => {
      map[cat] = docs.filter((d) => d.category === cat).length;
    });
    return map;
  }, [docs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter((d) => {
      const matchCat = categoryFilter === 'All' || d.category === categoryFilter;
      const matchSearch =
        !q ||
        (d.title || '').toLowerCase().includes(q) ||
        (d.originalName || '').toLowerCase().includes(q) ||
        (d.notes || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [docs, categoryFilter, search]);

  return (
    <div className="duties-page">
      {/* 1. Document Vault & Clean Category Nav */}
      <section className="card duties-section-card">
        <div className="card-header" style={{ marginBottom: '1rem' }}>
          <div>
            <div className="section-eyebrow" style={{ marginBottom: '0.2rem' }}>Medical Records Vault</div>
            <h2 className="card-title"><FolderLock size={20} /> Privacy-Controlled Document Storage</h2>
            <p className="duties-sub">
              Keep prescriptions, lab reports, discharge summaries, and insurance cards organized for doctor visits.
            </p>
          </div>
          <div className="doc-search-box">
            <Search size={15} />
            <input
              className="input doc-search-input"
              placeholder="Search documents..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Dedicated Clean Horizontal Category Nav */}
        <nav className="doc-nav-bar" aria-label="Document categories">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`doc-nav-tab ${categoryFilter === cat ? 'active' : ''}`}
              onClick={() => setCategoryFilter(cat)}
            >
              <span>{cat}</span>
              <span className="doc-nav-count">{counts[cat] || 0}</span>
            </button>
          ))}
        </nav>

        {/* Document List */}
        {filtered.length === 0 ? (
          <div className="duties-empty">
            No documents found in <strong>{categoryFilter}</strong>.
          </div>
        ) : (
          <div className="doc-list">
            {filtered.map((doc) => (
              <div key={doc._id} className="doc-item-card">
                <div className="doc-item-left">
                  <div className="doc-file-icon" aria-hidden="true">
                    <FileText size={20} />
                  </div>
                  <div className="doc-item-body">
                    <div className="doc-item-title-row">
                      <strong className="doc-item-title">{doc.title}</strong>
                      <span className="badge badge-info">{doc.category}</span>
                    </div>
                    <div className="doc-item-meta">
                      <span>{doc.originalName || 'Attached file'}</span>
                      <span>•</span>
                      <span className="doc-meta-inline"><UserCheck size={12} /> {doc.uploadedBy}</span>
                      <span>•</span>
                      <span className="doc-meta-inline"><Calendar size={12} /> {new Date(doc.uploadedAt).toLocaleDateString()}</span>
                    </div>
                    {doc.notes && <div className="doc-item-notes">{doc.notes}</div>}
                  </div>
                </div>

                <div className="doc-item-actions">
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => handleDownload(doc)}>
                    <Download size={14} /> Download
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleDelete(doc._id)}
                    aria-label={`Delete ${doc.title}`}
                    title="Delete document"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Structured Upload New Document Section */}
      <section className="card duties-section-card">
        <div className="card-header" style={{ marginBottom: '1rem' }}>
          <div>
            <div className="section-eyebrow" style={{ marginBottom: '0.2rem' }}>Add Record</div>
            <h3 className="card-title"><Upload size={18} /> Upload New Document</h3>
            <p className="duties-sub">
              Select a PDF, image, or report file and label it clearly for quick retrieval.
            </p>
          </div>
        </div>

        <form onSubmit={handleUpload} className="doc-upload-form">
          <div className="doc-upload-layout">
            {/* Left: Clean File Dropzone */}
            <div className="doc-dropzone-col">
              <input
                ref={fileInputRef}
                id="doc-file-input"
                type="file"
                className="sr-only-input"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.txt"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              <label htmlFor="doc-file-input" className={`doc-dropzone ${file ? 'has-file' : ''}`}>
                <div className="doc-dropzone-icon">
                  <Upload size={22} />
                </div>
                {file ? (
                  <div className="doc-selected-file">
                    <strong>{file.name}</strong>
                    <span>{(file.size / 1024).toFixed(1)} KB • Click to replace</span>
                  </div>
                ) : (
                  <div className="doc-selected-file">
                    <strong>Click to choose a file</strong>
                    <span>PDF, JPG, PNG, or DOC up to 10 MB</span>
                  </div>
                )}
              </label>
              {file && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => {
                    setFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                >
                  <X size={13} /> Clear selected file
                </button>
              )}
            </div>

            {/* Right: Clean Structured Metadata Fields */}
            <div className="doc-fields-col">
              <div className="med-change-grid-2">
                <div className="field">
                  <label>Document Title</label>
                  <input
                    className="input"
                    placeholder="e.g. Cardiology ECG Report"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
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
              </div>

              <div className="field">
                <label>Notes (Optional)</label>
                <input
                  className="input"
                  placeholder="Summary notes for caregivers or doctor..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="doc-upload-footer">
            <span className="doc-privacy-note">
              <ShieldCheck size={15} /> Stored privately for authorized family members only.
            </span>
            <button className="btn btn-primary btn-sm" type="submit" disabled={uploading}>
              <Upload size={14} /> {uploading ? 'Uploading...' : 'Save Document'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
