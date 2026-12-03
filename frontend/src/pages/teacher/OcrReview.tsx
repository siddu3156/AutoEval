import { useState, useRef } from 'react';
import Layout from '../../components/layout/Layout';
import { Upload, FileText, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Edit3, Save, ArrowRight, AlertCircle } from 'lucide-react';
import { apiForm } from '../../api/client';

export default function OcrReview() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pages, setPages] = useState<{ image: string; text: string; corrected: string }[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [editing, setEditing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleExtract = async () => {
    if (!file) return;
    setLoading(true); setError(''); setPages([]);
    try {
      const fd = new FormData();
      fd.append('file', file);
      // POST /ocr endpoint — returns per-page results
      const data = await apiForm('/ocr', fd);
      if (Array.isArray(data.pages)) {
        setPages(data.pages.map((p: any) => ({ image: p.image || '', text: p.text || '', corrected: p.text || '' })));
      } else {
        setError('OCR endpoint not yet available. Connect the backend /ocr route.');
      }
    } catch (err: any) {
      setError(`OCR failed: ${err.message}. Ensure the backend /ocr endpoint is running.`);
    } finally {
      setLoading(false);
    }
  };

  const saveCorrection = () => {
    setPages(prev => prev.map((p, i) => i === currentPage ? { ...p, corrected: p.corrected } : p));
    setEditing(false);
  };

  return (
    <Layout role="teacher" pageTitle="OCR Review">
      <div className="page-header">
        <h1>OCR Review</h1>
        <p>Extract text from uploaded answer sheets using PaddleOCR, review and correct before evaluation.</p>
      </div>

      {/* Upload section */}
      {pages.length === 0 && (
        <div className="card" style={{ marginBottom: '24px' }}>
          <h3 style={{ marginBottom: '16px' }}>Upload Answer Sheet for OCR</h3>
          {file ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#EBF2FB', borderRadius: '6px', marginBottom: '16px' }}>
              <FileText size={18} color="#2563A6" />
              <span style={{ flex: 1, fontSize: '0.875rem', fontWeight: 500 }}>{file.name}</span>
              <button className="btn btn-outline btn-sm" onClick={() => setFile(null)}>Remove</button>
            </div>
          ) : (
            <label className="upload-zone" style={{ cursor: 'pointer', display: 'block', marginBottom: '16px' }}>
              <Upload size={32} color="#64748B" style={{ margin: '0 auto 12px' }} />
              <p>Click to upload answer sheet PDF or image</p>
              <div className="upload-hint">PDF, JPG, JPEG, PNG</div>
              <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && setFile(e.target.files[0])} />
            </label>
          )}
          {error && <div className="alert alert-error" style={{ marginBottom: '12px' }}><AlertCircle size={16} />{error}</div>}
          <button className="btn btn-primary" onClick={handleExtract} disabled={!file || loading}>
            {loading ? <span className="spinner" /> : null}
            {loading ? 'Extracting text with PaddleOCR...' : 'Extract Text (PaddleOCR)'}
          </button>
        </div>
      )}

      {/* Review Interface */}
      {pages.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          {/* Left: Original image */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3>Original Page {currentPage + 1} of {pages.length}</h3>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button className="btn btn-ghost btn-sm" onClick={() => setZoom(z => Math.max(0.5, z - 0.25))}><ZoomOut size={14} /></button>
                <span style={{ fontSize: '0.8rem', color: '#64748B', padding: '0 6px', lineHeight: '28px' }}>{Math.round(zoom * 100)}%</span>
                <button className="btn btn-ghost btn-sm" onClick={() => setZoom(z => Math.min(2.5, z + 0.25))}><ZoomIn size={14} /></button>
              </div>
            </div>
            <div style={{ overflow: 'auto', maxHeight: '500px', border: '1px solid #E5E7EB', borderRadius: '6px' }}>
              {pages[currentPage].image ? (
                <img src={`data:image/png;base64,${pages[currentPage].image}`} alt={`Page ${currentPage + 1}`}
                  style={{ width: `${zoom * 100}%`, display: 'block' }} />
              ) : (
                <div className="empty-state"><p>No image preview available for this page.</p></div>
              )}
            </div>
            {/* Page navigation */}
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginTop: '12px' }}>
              <button className="btn btn-outline btn-sm" onClick={() => setCurrentPage(p => p - 1)} disabled={currentPage === 0}><ChevronLeft size={14} /></button>
              <span style={{ fontSize: '0.875rem' }}>Page {currentPage + 1} / {pages.length}</span>
              <button className="btn btn-outline btn-sm" onClick={() => setCurrentPage(p => p + 1)} disabled={currentPage === pages.length - 1}><ChevronRight size={14} /></button>
            </div>
          </div>

          {/* Right: OCR Text */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3>Extracted Text</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                {!editing ? (
                  <button className="btn btn-outline btn-sm" onClick={() => setEditing(true)}><Edit3 size={14} /> Edit</button>
                ) : (
                  <button className="btn btn-primary btn-sm" onClick={saveCorrection}><Save size={14} /> Save</button>
                )}
              </div>
            </div>
            {editing ? (
              <textarea value={pages[currentPage].corrected}
                onChange={e => setPages(prev => prev.map((p, i) => i === currentPage ? { ...p, corrected: e.target.value } : p))}
                style={{ width: '100%', minHeight: '400px', padding: '12px', border: '1.5px solid #2563A6', borderRadius: '6px', fontFamily: 'inherit', fontSize: '0.875rem', lineHeight: 1.7, resize: 'vertical' }} />
            ) : (
              <div style={{ minHeight: '400px', padding: '12px', background: '#F8FAFC', borderRadius: '6px', fontSize: '0.875rem', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                {pages[currentPage].corrected || <span style={{ color: '#9CA3AF' }}>No text extracted for this page.</span>}
              </div>
            )}
            {pages[currentPage].text !== pages[currentPage].corrected && (
              <div className="alert alert-warning" style={{ marginTop: '12px', fontSize: '0.8rem' }}>
                This page has been corrected. Original OCR output is preserved separately.
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
              <button className="btn btn-primary" onClick={() => alert('Proceed to evaluation with corrected text.')}>
                Continue to Evaluation <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {pages.length > 0 && (
        <div style={{ marginTop: '16px' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => { setPages([]); setFile(null); }}>Upload Different File</button>
        </div>
      )}
    </Layout>
  );
}
