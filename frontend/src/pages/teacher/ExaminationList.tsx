import { useState, useEffect } from 'react';
import Layout from '../../components/layout/Layout';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Eye, PlusCircle } from 'lucide-react';

export default function ExaminationList() {
  const navigate = useNavigate();
  const [exams, setExams] = useState<any[]>([]);

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem('autoeval_exams') || '[]');
    setExams(stored);
  }, []);

  return (
    <Layout role="teacher" pageTitle="My Examinations">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>My Examinations</h1>
          <p>View and manage your created examinations.</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/teacher/examinations/new')}>
          <PlusCircle size={16} /> Create Examination
        </button>
      </div>

      <div className="card">
        {exams.length === 0 ? (
          <div className="empty-state">
            <BookOpen size={40} />
            <h3>No examinations yet</h3>
            <p>Create your first examination to start evaluating student answer sheets.</p>
            <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => navigate('/teacher/examinations/new')}>Create Examination</button>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Examination Name</th>
                  <th>Subject</th>
                  <th>Date</th>
                  <th>Max Marks</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {exams.map((e: any) => (
                  <tr key={e.id}>
                    <td style={{ fontWeight: 500 }}>{e.name}</td>
                    <td>{e.subject}</td>
                    <td>{e.date || '—'}</td>
                    <td>{e.marks}</td>
                    <td><span className="badge badge-green">Active</span></td>
                    <td>
                      <button className="btn btn-outline btn-sm" onClick={() => navigate('/teacher/upload', { state: { examId: e.id } })}>
                        <Eye size={14} /> Upload Sheets
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
