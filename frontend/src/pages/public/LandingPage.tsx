import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Eye, EyeOff, BookOpen, Cpu, BarChart2, FileSearch } from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();
  const [loginType, setLoginType] = useState<'admin' | 'teacher'>('teacher');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // Frontend auth integration layer — replace with real API call when backend auth is ready
      if (loginType === 'admin' && email === 'admin@autoeval.in' && password === 'admin123') {
        localStorage.setItem('autoeval_user', JSON.stringify({ role: 'admin', name: 'Administrator', email }));
        navigate('/admin');
      } else if (loginType === 'teacher' && email && password) {
        localStorage.setItem('autoeval_user', JSON.stringify({ role: 'teacher', name: 'Teacher', email }));
        navigate('/teacher');
      } else {
        setError('Invalid credentials. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: Cpu,        title: 'PaddleOCR-VL',           desc: 'Vision-language OCR extracts handwritten text from answer sheets with high accuracy.' },
    { icon: FileSearch, title: 'Text Similarity (SBERT)', desc: 'Sentence transformer models compare extracted text against reference answers semantically.' },
    { icon: BarChart2,  title: 'Diagram Comparison',      desc: 'OpenCLIP evaluates diagram similarity between student drawings and reference diagrams.' },
    { icon: BookOpen,   title: 'Weighted Scoring',        desc: 'Teachers configure text and diagram weights. AutoEval computes the final mark automatically.' },
  ];

  return (
    <div style={{ fontFamily: 'Inter, sans-serif', minHeight: '100vh', background: '#fff', color: '#263238' }}>
      {/* NAV */}
      <nav className="public-nav">
        <span className="public-nav-logo">AutoEval</span>
        <div className="public-nav-links">
          <a href="#about">About</a>
          <a href="#features">Features</a>
          <a href="#how">How It Works</a>
          <a href="#contact">Contact</a>
        </div>
        <div className="public-nav-actions">
          <button className="btn btn-outline btn-sm" onClick={() => document.getElementById('login-panel')?.scrollIntoView({ behavior: 'smooth' })}>Login</button>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/register')}>Free Trial</button>
        </div>
      </nav>

      {/* HERO — 2-column */}
      <section className="landing-hero" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '48px', alignItems: 'center', paddingTop: '100px' }}>
        {/* LEFT */}
        <div>
          <div style={{ display: 'inline-block', background: '#EBF2FB', color: '#2563A6', padding: '4px 14px', borderRadius: '4px', fontSize: '0.78rem', fontWeight: 600, marginBottom: '20px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            Examination Evaluation Platform
          </div>
          <h1 style={{ fontSize: '2.4rem', fontWeight: 700, lineHeight: 1.2, color: '#263238', marginBottom: '20px' }}>
            Automate Handwritten<br />Answer Sheet Evaluation
          </h1>
          <p style={{ fontSize: '1rem', color: '#64748B', lineHeight: 1.7, marginBottom: '32px', maxWidth: '480px' }}>
            AutoEval assists teachers in evaluating handwritten answer sheets using OCR, semantic text comparison, diagram analysis, and configurable weighted scoring — reducing evaluation time significantly.
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button className="btn btn-primary btn-lg" onClick={() => navigate('/register')}>Get Started</button>
            <a href="#features" className="btn btn-outline btn-lg" style={{ textDecoration: 'none' }}>View Features</a>
          </div>
          <div style={{ display: 'flex', gap: '32px', marginTop: '40px' }}>
            {[['OCR', 'PaddleOCR-VL'], ['Scoring', 'SBERT + CLIP'], ['Format', 'PDF & Images']].map(([k, v]) => (
              <div key={k}>
                <div style={{ fontSize: '0.78rem', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{k}</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#263238', marginTop: '2px' }}>{v}</div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT — Login Panel */}
        <div id="login-panel" className="card" style={{ maxWidth: '420px', margin: '0 auto', boxShadow: '0 4px 24px rgba(0,0,0,0.10)' }}>
          <h2 style={{ fontSize: '1.2rem', marginBottom: '4px', color: '#263238' }}>Sign In to AutoEval</h2>
          <p style={{ marginBottom: '20px', fontSize: '0.875rem' }}>Access the evaluation platform</p>

          {/* Role tabs */}
          <div style={{ display: 'flex', border: '1px solid #E5E7EB', borderRadius: '6px', overflow: 'hidden', marginBottom: '20px' }}>
            {(['teacher', 'admin'] as const).map(r => (
              <button key={r} onClick={() => setLoginType(r)}
                style={{ flex: 1, padding: '8px', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem', fontWeight: loginType === r ? 600 : 400, background: loginType === r ? '#2563A6' : '#fff', color: loginType === r ? '#fff' : '#64748B', transition: 'all 0.15s' }}>
                {r === 'admin' ? 'Administrator' : 'Teacher'}
              </button>
            ))}
          </div>

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input className="form-input" type="email" placeholder="you@institution.edu" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <input className="form-input" type={showPw ? 'text' : 'password'} placeholder="Enter password" value={password} onChange={e => setPassword(e.target.value)} required style={{ paddingRight: '40px' }} />
                <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            {error && <div className="alert alert-error">{error}</div>}
            <button className="btn btn-primary btn-full" type="submit" disabled={loading}>
              {loading ? <span className="spinner" /> : null}
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <hr className="divider" />
          <div style={{ textAlign: 'center', fontSize: '0.875rem', color: '#64748B' }}>
            New teacher?{' '}
            <Link to="/register" style={{ color: '#2563A6', fontWeight: 500 }}>Register for free trial</Link>
          </div>
          {loginType === 'admin' && (
            <div className="alert alert-info" style={{ marginTop: '12px', fontSize: '0.8rem' }}>
              Admin demo: admin@autoeval.in / admin123
            </div>
          )}
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" style={{ background: '#F8FAFC', padding: '64px 48px' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          <div className="section-title">
            <h2>About AutoEval</h2>
            <p>Designed for university examinations</p>
          </div>
          <div style={{ maxWidth: '760px', margin: '0 auto', fontSize: '0.95rem', color: '#64748B', lineHeight: 1.8, textAlign: 'center' }}>
            AutoEval is an AI-assisted examination evaluation platform built for educational institutions. It supports teachers in evaluating large volumes of handwritten answer sheets by automating text extraction, semantic comparison, and diagram analysis. Teachers retain full control — reviewing OCR results, editing corrections, and approving final marks.
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" style={{ padding: '64px 48px', maxWidth: '1280px', margin: '0 auto' }}>
        <div className="section-title">
          <h2>Core Features</h2>
          <p>Built on proven open-source AI models</p>
        </div>
        <div className="grid-2" style={{ gap: '24px' }}>
          {features.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card" style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
              <div style={{ background: '#EBF2FB', borderRadius: '8px', padding: '10px', flexShrink: 0 }}>
                <Icon size={22} color="#2563A6" />
              </div>
              <div>
                <h4 style={{ marginBottom: '6px' }}>{title}</h4>
                <p style={{ fontSize: '0.875rem' }}>{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" style={{ background: '#F8FAFC', padding: '64px 48px' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          <div className="section-title">
            <h2>How AutoEval Works</h2>
            <p>A structured workflow from upload to result</p>
          </div>
          <div style={{ display: 'flex', gap: '0', justifyContent: 'center', flexWrap: 'wrap' }}>
            {[
              ['1', 'Create Examination', 'Set up examination details, upload question paper and reference answer key.'],
              ['2', 'Upload Answer Sheets', 'Upload student handwritten PDFs or images per examination.'],
              ['3', 'OCR Extraction', 'PaddleOCR-VL extracts handwritten text. Teacher reviews and corrects.'],
              ['4', 'Automated Evaluation', 'SBERT and CLIP compare text and diagrams against reference answers.'],
              ['5', 'Review & Approve', 'Teacher reviews AI-suggested marks, edits if needed, and approves.'],
            ].map(([num, title, desc], i) => (
              <div key={num} style={{ display: 'flex', alignItems: 'flex-start', gap: '0' }}>
                <div style={{ textAlign: 'center', maxWidth: '180px', padding: '0 16px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#2563A6', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', fontWeight: 700, fontSize: '0.875rem' }}>{num}</div>
                  <h4 style={{ fontSize: '0.9rem', marginBottom: '6px' }}>{title}</h4>
                  <p style={{ fontSize: '0.78rem' }}>{desc}</p>
                </div>
                {i < 4 && <div style={{ width: '40px', borderTop: '2px dashed #E5E7EB', marginTop: '18px', flexShrink: 0 }} />}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" style={{ padding: '64px 48px', maxWidth: '1280px', margin: '0 auto', textAlign: 'center' }}>
        <h2 style={{ marginBottom: '12px' }}>Get Started Today</h2>
        <p style={{ marginBottom: '28px', maxWidth: '500px', margin: '0 auto 28px' }}>Register your institution and start evaluating answer sheets with AutoEval.</p>
        <button className="btn btn-primary btn-lg" onClick={() => navigate('/register')}>Start Free Trial</button>
      </section>

      {/* FOOTER */}
      <footer style={{ background: '#263238', color: 'rgba(255,255,255,0.6)', padding: '32px 48px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.825rem', flexWrap: 'wrap', gap: '12px' }}>
        <span style={{ color: '#fff', fontWeight: 600 }}>AutoEval</span>
        <span>Examination Evaluation Platform</span>
        <div style={{ display: 'flex', gap: '24px' }}>
          <a href="#" style={{ color: 'rgba(255,255,255,0.6)' }}>Privacy Policy</a>
          <a href="#" style={{ color: 'rgba(255,255,255,0.6)' }}>Terms of Use</a>
          <a href="#contact" style={{ color: 'rgba(255,255,255,0.6)' }}>Support</a>
        </div>
      </footer>
    </div>
  );
}
