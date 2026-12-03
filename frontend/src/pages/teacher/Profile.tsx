import { useState } from 'react';
import Layout from '../../components/layout/Layout';
import { User, Lock, Save } from 'lucide-react';

export default function Profile() {
  const userStr = localStorage.getItem('autoeval_user');
  const user = userStr ? JSON.parse(userStr) : {};
  const [name, setName] = useState(user.name || '');
  const [email] = useState(user.email || '');
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [saved, setSaved] = useState('');
  const [pwError, setPwError] = useState('');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = { ...user, name };
    localStorage.setItem('autoeval_user', JSON.stringify(updated));
    setSaved('Profile updated successfully.');
    setTimeout(() => setSaved(''), 3000);
  };

  const handleChangePw = (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (newPw !== confirmPw) { setPwError('Passwords do not match.'); return; }
    if (newPw.length < 8) { setPwError('Password must be at least 8 characters.'); return; }
    setSaved('Password change requires backend auth API.');
    setTimeout(() => setSaved(''), 3000);
  };

  return (
    <Layout role="teacher" pageTitle="Profile">
      <div className="page-header">
        <h1>Profile & Settings</h1>
        <p>Manage your account details and preferences.</p>
      </div>

      <div style={{ maxWidth: '640px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* Profile */}
        <div className="card">
          <h3 style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <User size={18} color="#2563A6" /> Account Information
          </h3>
          <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" value={name} onChange={e => setName(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input className="form-input" value={email} disabled style={{ background: '#F8FAFC', color: '#64748B' }} />
              <span className="form-error" style={{ color: '#64748B' }}>Email cannot be changed here. Contact administrator.</span>
            </div>
            <div className="form-group">
              <label className="form-label">Role</label>
              <input className="form-input" value={user.role === 'admin' ? 'Administrator' : 'Teacher'} disabled style={{ background: '#F8FAFC', color: '#64748B' }} />
            </div>
            {saved && <div className="alert alert-success">{saved}</div>}
            <button className="btn btn-primary" type="submit" style={{ alignSelf: 'flex-start' }}>
              <Save size={16} /> Save Changes
            </button>
          </form>
        </div>

        {/* Password */}
        <div className="card">
          <h3 style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Lock size={18} color="#2563A6" /> Change Password
          </h3>
          <form onSubmit={handleChangePw} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input className="form-input" type="password" value={currentPw} onChange={e => setCurrentPw(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input className="form-input" type="password" placeholder="Min. 8 characters" value={newPw} onChange={e => setNewPw(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input className="form-input" type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} required />
            </div>
            {pwError && <div className="alert alert-error">{pwError}</div>}
            <button className="btn btn-outline" type="submit" style={{ alignSelf: 'flex-start' }}>Update Password</button>
          </form>
        </div>

        {/* App info */}
        <div className="card">
          <h3 style={{ marginBottom: '16px' }}>Application Information</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.875rem' }}>
            {[['Application', 'AutoEval'], ['Version', '1.0.0'], ['OCR Engine', 'PaddleOCR 2.9.1 (PP-OCRv4)'], ['Text Model', 'SBERT stsb-roberta-large'], ['Diagram Model', 'OpenCLIP ViT-B-32'], ['Backend', 'FastAPI + Uvicorn']].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #F1F5F9' }}>
                <span style={{ color: '#64748B' }}>{k}</span>
                <span style={{ fontWeight: 500 }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
