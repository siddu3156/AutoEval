import Layout from '../../components/layout/Layout';
import { BookOpen, Users, ClipboardList, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const stats = [
    { label: 'Total Teachers', value: '—', icon: Users },
    { label: 'Examinations', value: '—', icon: BookOpen },
    { label: 'Evaluations', value: '—', icon: ClipboardList },
    { label: 'Pending Reviews', value: '—', icon: Clock },
  ];

  return (
    <Layout role="admin" pageTitle="Dashboard">
      <div className="page-header">
        <h1>Administrator Dashboard</h1>
        <p>Manage teachers, examinations, and evaluation records.</p>
      </div>

      <div className="grid-4" style={{ marginBottom: '32px' }}>
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="card stat-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div className="stat-value">{value}</div>
                <div className="stat-label">{label}</div>
              </div>
              <div style={{ background: '#EBF2FB', padding: '10px', borderRadius: '8px' }}>
                <Icon size={20} color="#2563A6" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="alert alert-info" style={{ marginBottom: '24px' }}>
        Connect this dashboard to the backend API to display live statistics. Currently no stats API is configured.
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginBottom: '16px' }}>Quick Actions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button className="btn btn-outline" onClick={() => navigate('/admin/teachers')}>Manage Teachers</button>
            <button className="btn btn-outline" onClick={() => navigate('/admin/exams')}>View Examinations</button>
            <button className="btn btn-outline" onClick={() => navigate('/admin/reports')}>View Reports</button>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '16px' }}>System Status</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[['Backend API', 'http://127.0.0.1:8000'], ['OCR Engine', 'PaddleOCR-VL 3.7'], ['Text Model', 'SBERT (stsb-roberta-large)'], ['Diagram Model', 'OpenCLIP ViT-B-32']].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                <span style={{ color: '#64748B' }}>{k}</span>
                <span style={{ fontWeight: 500, color: '#263238' }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
