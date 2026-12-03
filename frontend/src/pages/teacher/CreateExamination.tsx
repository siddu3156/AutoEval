import { useState } from 'react';
import Layout from '../../components/layout/Layout';
import { useNavigate } from 'react-router-dom';
import { Upload, X, FileText } from 'lucide-react';

export default function CreateExamination() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', subject: '', department: '', semester: '',
    marks: '', date: '',
  });
  const [qPaper, setQPaper] = useState<File | null>(null);
  const [answerKey, setAnswerKey] = useState<File | null>(null);
  const [answerDiagram, setAnswerDiagram] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const setF = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const FileDropZone = ({ label, file, onFile, accept }: { label: string, file: File | null, onFile: (f: File) => void, accept: string }) => (
    <div>
      <label className="form-label">{label}</label>
      {file ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', border: '1.5px solid #E5E7EB', borderRadius: '6px', marginTop: '6px' }}>
          <FileText size={18} color="#2563A6" />
          <span style={{ flex: 1, fontSize: '0.875rem', color: '#263238' }}>{file.name}</span>
          <button onClick={() => onFile(null as any)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}><X size={16} /></button>
        </div>
      ) : (
        <label className="upload-zone" style={{ marginTop: '6px', display: 'block', cursor: 'pointer' }}>
          <div className="upload-zone-icon"><Upload size={28} /></div>
          <p>Drag and drop or click to upload</p>
          <div className="upload-hint">{accept.replace(/\./g, '').toUpperCase()} accepted</div>
          <input type="file" accept={accept} style={{ display: 'none' }} onChange={e => e.target.files?.[0] && onFile(e.target.files[0])} />
        </label>
      )}
    </div>
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!form.name || !form.subject || !form.marks) { setError('Please fill all required fields.'); return; }
    setSaving(true);
    try {
      // Save to localStorage until backend exam API is ready
      const exams = JSON.parse(localStorage.getItem('autoeval_exams') || '[]');
      const exam = {
        id: Date.now().toString(),
        ...form,
        createdAt: new Date().toISOString(),
        status: 'active',
        answerKeyFileName: answerKey?.name || null,
        diagramFileName: answerDiagram?.name || null,
      };
      exams.push(exam);
      localStorage.setItem('autoeval_exams', JSON.stringify(exams));
      // Store answer key text in session for reference by upload page
      setSuccess('Examination created successfully.');
      setTimeout(() => navigate('/teacher/examinations'), 1500);
    } catch (err: any) {
      setError(err.message || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout role="teacher" pageTitle="Create Examination">
      <div className="page-header">
        <h1>Create Examination</h1>
        <p>Set up a new examination with question paper and reference answer key.</p>
      </div>

      <form onSubmit={handleSave}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
          {/* Left column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className="card">
              <h3 style={{ marginBottom: '20px' }}>Examination Details</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Examination Name *</label>
                  <input className="form-input" placeholder="e.g. Mid-Semester Examination — Biology" value={form.name} onChange={setF('name')} required />
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Subject *</label>
                    <input className="form-input" placeholder="e.g. Biology" value={form.subject} onChange={setF('subject')} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department / Course</label>
                    <input className="form-input" placeholder="e.g. B.Sc. Life Sciences" value={form.department} onChange={setF('department')} />
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Semester</label>
                    <select className="form-input form-select" value={form.semester} onChange={setF('semester')}>
                      <option value="">Select semester</option>
                      {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Maximum Marks *</label>
                    <input className="form-input" type="number" min="1" placeholder="e.g. 100" value={form.marks} onChange={setF('marks')} required />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Examination Date</label>
                  <input className="form-input" type="date" value={form.date} onChange={setF('date')} />
                </div>
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: '20px' }}>Uploads</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <FileDropZone label="Question Paper (PDF)" file={qPaper} onFile={setQPaper} accept=".pdf,.jpg,.jpeg,.png" />
                <FileDropZone label="Reference Answer Key Text (PDF / Image)" file={answerKey} onFile={setAnswerKey} accept=".pdf,.jpg,.jpeg,.png" />
                <FileDropZone label="Reference Diagram Image" file={answerDiagram} onFile={setAnswerDiagram} accept=".jpg,.jpeg,.png" />
              </div>
            </div>
          </div>

          {/* Right column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className="card">
              <h3 style={{ marginBottom: '16px' }}>Marking Rubric</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Text Similarity Weight (%)</label>
                  <input className="form-input" type="number" min="0" max="100" defaultValue="70" />
                </div>
                <div className="form-group">
                  <label className="form-label">Diagram Similarity Weight (%)</label>
                  <input className="form-input" type="number" min="0" max="100" defaultValue="30" />
                </div>
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: '16px' }}>Save Examination</h3>
              {error && <div className="alert alert-error" style={{ marginBottom: '12px' }}>{error}</div>}
              {success && <div className="alert alert-success" style={{ marginBottom: '12px' }}>{success}</div>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button className="btn btn-primary btn-full" type="submit" disabled={saving}>
                  {saving ? <span className="spinner" /> : null}
                  {saving ? 'Saving...' : 'Save Examination'}
                </button>
                <button className="btn btn-ghost btn-full" type="button" onClick={() => navigate('/teacher/examinations')}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </Layout>
  );
}
