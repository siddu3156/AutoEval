import { useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import { BarChart2, Download, ClipboardList } from 'lucide-react';

export default function Reports() {
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    setHistory(JSON.parse(localStorage.getItem('autoeval_history') || '[]'));
  }, []);

  const total = history.length;
  const approved = history.filter(r => r.status === 'approved').length;
  const pending = history.filter(r => r.status === 'pending_review').length;
  const avgText = total ? (history.reduce((s, r) => s + r.textSim, 0) / total * 100).toFixed(1) : '—';
  const avgDiag = total ? (history.reduce((s, r) => s + r.diagramSim, 0) / total * 100).toFixed(1) : '—';

  return (
    <Layout role="teacher" pageTitle="Reports">
      <div className="page-header">
        <h1>Reports</h1>
        <p>Evaluation statistics and summaries. Data reflects actual evaluated answer sheets.</p>
      </div>

      {total === 0 ? (
        <div className="card">
          <div className="empty-state">
            <BarChart2 size={40} />
            <h3>No evaluation data yet</h3>
            <p>Evaluate answer sheets to generate reports.</p>
          </div>
        </div>
      ) : (
        <>
          <div className="grid-4" style={{ marginBottom: '24px' }}>
            {[
              { label: 'Total Evaluated', value: total },
              { label: 'Approved', value: approved },
              { label: 'Pending Review', value: pending },
              { label: 'Avg Text Similarity', value: `${avgText}%` },
            ].map(({ label, value }) => (
              <div key={label} className="card stat-card">
                <div className="stat-value">{value}</div>
                <div className="stat-label">{label}</div>
              </div>
            ))}
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3>Evaluation Records</h3>
              <button className="btn btn-outline btn-sm"><Download size={14} /> Export</button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>USN</th><th>Date</th><th>Marks</th><th>Text Sim.</th><th>Diagram Sim.</th><th>AI Score</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((r: any) => (
                    <tr key={r.id}>
                      <td>{r.usn || '—'}</td>
                      <td>{r.date?.slice(0, 10)}</td>
                      <td>{r.marks}</td>
                      <td>{(r.textSim * 100).toFixed(1)}%</td>
                      <td>{(r.diagramSim * 100).toFixed(1)}%</td>
                      <td style={{ fontWeight: 600 }}>{((r.textSim * r.textWeight + r.diagramSim * r.diagramWeight) * r.marks).toFixed(2)}</td>
                      <td><span className={`badge ${r.status === 'approved' ? 'badge-green' : 'badge-yellow'}`}>{r.status === 'approved' ? 'Approved' : 'Pending'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <div className="alert alert-info" style={{ marginTop: '20px' }}>
        Connect to backend reporting API to export PDF reports and examination-wise summaries.
      </div>
    </Layout>
  );
}
