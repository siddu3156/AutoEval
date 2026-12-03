import { useState, useRef } from 'react';
import Layout from '../../components/layout/Layout';
import { useNavigate, useLocation } from 'react-router-dom';
import { Upload, FileText, X, AlertCircle } from 'lucide-react';
import { apiForm } from '../../api/client';

export default function UploadAnswerSheet() {
  const navigate = useNavigate();
  const location = useLocation();

  const [examId] = useState<string>((location.state as any)?.examId || '');
  const [usn, setUsn] = useState('');
  const [answerSheet, setAnswerSheet] = useState<File | null>(null);
  const [refDiagram, setRefDiagram] = useState<File | null>(null);
  const [refText, setRefText] = useState('');
  const [marks, setMarks] = useState('10');
  const [textWeight, setTextWeight] = useState(0.7);
  const [diagramWeight, setDiagramWeight] = useState(0.3);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<any>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const diagRef = useRef<HTMLInputElement>(null);

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setResult(null);
    if (!answerSheet) { setError('Please upload a student answer sheet.'); return; }
    if (!refDiagram)  { setError('Please upload a reference diagram.'); return; }
    if (!refText.trim()) { setError('Please enter the reference answer text.'); return; }
    setEvaluating(true);
    try {
      const fd = new FormData();
      fd.append('answer_key_text', refText);
      fd.append('answer_key_diagram', refDiagram);
      fd.append('answer_sheets', answerSheet);
      const data = await apiForm('/similarity', fd);
      // Save result to evaluation history
      const history = JSON.parse(localStorage.getItem('autoeval_history') || '[]');
      history.push({
        id: Date.now().toString(),
        usn,
        examId,
        date: new Date().toISOString(),
        marks: parseFloat(marks),
        textSim: data[0]?.[0] ?? 0,
        diagramSim: data[0]?.[1] ?? 0,
        textWeight,
        diagramWeight,
        status: 'pending_review',
      });
      localStorage.setItem('autoeval_history', JSON.stringify(history));
      setResult({ ...data[0], marks: parseFloat(marks), textWeight, diagramWeight });
    } catch (err: any) {
      setError(err.message || 'Evaluation failed. Check backend server.');
    } finally {
      setEvaluating(false);
    }
  };

  const totalScore = result
    ? ((result[0] * textWeight + result[1] * diagramWeight) * parseFloat(marks)).toFixed(2)
    : null;

  return (
    <Layout role="teacher" pageTitle="Upload Answer Sheet">
      <div className="page-header">
        <h1>Upload Answer Sheet</h1>
        <p>Upload a student's handwritten answer sheet and evaluate it against the reference answer.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: result ? '1fr 1fr' : '1fr', gap: '24px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <form onSubmit={handleEvaluate} style={{ display: 'contents' }}>
            {/* Student Info */}
            <div className="card">
              <h3 style={{ marginBottom: '16px' }}>Student Details</h3>
              <div className="form-group">
                <label className="form-label">Student USN / Roll Number</label>
                <input className="form-input" placeholder="e.g. 1AB22CS001" value={usn} onChange={e => setUsn(e.target.value)} required />
              </div>
            </div>

            {/* Reference Answer */}
            <div className="card">
              <h3 style={{ marginBottom: '16px' }}>Reference Answer</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Reference Answer Text *</label>
                  <textarea className="form-input" rows={5} placeholder="Paste the model answer text here..." value={refText} onChange={e => setRefText(e.target.value)} style={{ resize: 'vertical' }} />
                </div>
                <div className="form-group">
                  <label className="form-label">Reference Diagram *</label>
                  {refDiagram ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px', border: '1.5px solid #E5E7EB', borderRadius: '6px' }}>
                      <FileText size={16} color="#2563A6" />
                      <span style={{ flex: 1, fontSize: '0.875rem' }}>{refDiagram.name}</span>
                      <button type="button" onClick={() => setRefDiagram(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}><X size={14} /></button>
                    </div>
                  ) : (
                    <label className="upload-zone" style={{ marginTop: '6px', cursor: 'pointer', display: 'block' }}>
                      <Upload size={24} color="#64748B" style={{ margin: '0 auto 8px' }} />
                      <p>Click to upload reference diagram</p>
                      <div className="upload-hint">JPG, JPEG, PNG</div>
                      <input ref={diagRef} type="file" accept=".jpg,.jpeg,.png" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && setRefDiagram(e.target.files[0])} />
                    </label>
                  )}
                </div>
              </div>
            </div>

            {/* Answer Sheet Upload */}
            <div className="card">
              <h3 style={{ marginBottom: '16px' }}>Student Answer Sheet *</h3>
              {answerSheet ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', border: '1.5px solid #2563A6', borderRadius: '6px', background: '#EBF2FB' }}>
                  <FileText size={18} color="#2563A6" />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.875rem', fontWeight: 500 }}>{answerSheet.name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748B' }}>{(answerSheet.size / 1024).toFixed(1)} KB</div>
                  </div>
                  <button type="button" onClick={() => setAnswerSheet(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={16} /></button>
                </div>
              ) : (
                <label className="upload-zone" style={{ cursor: 'pointer', display: 'block' }}>
                  <Upload size={32} color="#64748B" style={{ margin: '0 auto 12px' }} />
                  <p>Click or drag to upload handwritten answer sheet</p>
                  <div className="upload-hint">PDF, JPG, JPEG, PNG</div>
                  <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && setAnswerSheet(e.target.files[0])} />
                </label>
              )}
            </div>

            {/* Scoring Config */}
            <div className="card">
              <h3 style={{ marginBottom: '16px' }}>Scoring Configuration</h3>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Maximum Marks</label>
                  <input className="form-input" type="number" min="1" value={marks} onChange={e => setMarks(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Text Weight (0–1)</label>
                  <input className="form-input" type="number" step="0.1" min="0" max="1" value={textWeight} onChange={e => setTextWeight(parseFloat(e.target.value))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Diagram Weight (0–1)</label>
                  <input className="form-input" type="number" step="0.1" min="0" max="1" value={diagramWeight} onChange={e => setDiagramWeight(parseFloat(e.target.value))} />
                </div>
              </div>
            </div>

            {error && <div className="alert alert-error"><AlertCircle size={16} />{error}</div>}

            <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={evaluating}>
              {evaluating ? <span className="spinner" /> : <Upload size={18} />}
              {evaluating ? 'Evaluating... (OCR + SBERT + CLIP running)' : 'Upload & Evaluate'}
            </button>
          </form>
        </div>

        {/* Result Panel */}
        {result && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className="card" style={{ borderTop: '3px solid #2563A6' }}>
              <h3 style={{ marginBottom: '16px' }}>Evaluation Results</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px', background: '#F8FAFC', borderRadius: '6px' }}>
                  <span style={{ color: '#64748B', fontSize: '0.875rem' }}>Text Similarity</span>
                  <span style={{ fontWeight: 600 }}>{(result[0] * 100).toFixed(1)}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px', background: '#F8FAFC', borderRadius: '6px' }}>
                  <span style={{ color: '#64748B', fontSize: '0.875rem' }}>Diagram Similarity</span>
                  <span style={{ fontWeight: 600 }}>{(result[1] * 100).toFixed(1)}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '14px', background: '#EBF2FB', borderRadius: '6px', borderLeft: '3px solid #2563A6' }}>
                  <span style={{ fontWeight: 600, color: '#2563A6' }}>AI Suggested Score</span>
                  <span style={{ fontWeight: 700, fontSize: '1.1rem', color: '#2563A6' }}>{totalScore} / {marks}</span>
                </div>
              </div>
              {result[2] && !result[2].startsWith('[OCR:') && (
                <div style={{ marginTop: '16px' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748B', marginBottom: '6px', textTransform: 'uppercase' }}>Extracted Text (OCR)</div>
                  <div style={{ fontSize: '0.8rem', color: '#263238', background: '#F8FAFC', padding: '10px', borderRadius: '6px', maxHeight: '120px', overflowY: 'auto', lineHeight: 1.6 }}>{result[2]}</div>
                </div>
              )}
              {result[4] && (
                <div style={{ marginTop: '16px' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748B', marginBottom: '6px', textTransform: 'uppercase' }}>Answer Sheet Preview</div>
                  <img src={`data:image/png;base64,${result[4]}`} alt="Answer Sheet" style={{ width: '100%', borderRadius: '6px', border: '1px solid #E5E7EB' }} />
                </div>
              )}
              {result[3] && (
                <div style={{ marginTop: '12px' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748B', marginBottom: '6px', textTransform: 'uppercase' }}>Extracted Diagram</div>
                  <img src={`data:image/png;base64,${result[3]}`} alt="Diagram" style={{ width: '100%', borderRadius: '6px', border: '1px solid #E5E7EB' }} />
                </div>
              )}
              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button className="btn btn-primary" onClick={() => navigate('/teacher/history')}>View History</button>
                <button className="btn btn-outline" onClick={() => { setResult(null); setAnswerSheet(null); setUsn(''); }}>Evaluate Another</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
