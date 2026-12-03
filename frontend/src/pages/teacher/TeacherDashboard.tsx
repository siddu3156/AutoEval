import { useState, useEffect } from 'react';
import Layout from '../../components/layout/Layout';
import { BookOpen, Upload, ClipboardList, Clock, PlusCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const userStr = localStorage.getItem('autoeval_user');
  const user = userStr ? JSON.parse(userStr) : null;

  return (
    <Layout role="teacher" pageTitle="Dashboard">
      <div className="page-header">
        <h1>Welcome, {user?.name || 'Teacher'}</h1>
        <p>Manage your examinations and evaluate student answer sheets.</p>
      </div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom: '32px' }}>
        {[
          { label: 'My Examinations', value: '—', icon: BookOpen },
          { label: 'Answer Sheets', value: '—', icon: Upload },
          { label: 'Evaluations Done', value: '—', icon: ClipboardList },
          { label: 'Pending Reviews', value: '—', icon: Clock },
        ].map(({ label, value, icon: Icon }) => (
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

      <div className="grid-2" style={{ marginBottom: '24px' }}>
        {/* Quick Actions */}
        <div className="card">
          <h3 style={{ marginBottom: '16px' }}>Quick Actions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button className="btn btn-primary" onClick={() => navigate('/teacher/examinations/new')}>
              <PlusCircle size={16} /> Create New Examination
            </button>
            <button className="btn btn-outline" onClick={() => navigate('/teacher/upload')}>
              <Upload size={16} /> Upload Answer Sheet
            </button>
            <button className="btn btn-outline" onClick={() => navigate('/teacher/history')}>
              <ClipboardList size={16} /> View Evaluation History
            </button>
          </div>
        </div>
        {/* Recent Examinations */}
        <div className="card">
          <h3 style={{ marginBottom: '16px' }}>Recent Examinations</h3>
          <div className="empty-state" style={{ padding: '20px' }}>
            <BookOpen size={32} />
            <h3>No examinations yet</h3>
            <p>Create your first examination to get started.</p>
          </div>
        </div>
      </div>

      <div className="alert alert-info">
        <span>Connect the teacher dashboard to backend APIs to display live examination and evaluation data.</span>
      </div>
    </Layout>
  );
}
