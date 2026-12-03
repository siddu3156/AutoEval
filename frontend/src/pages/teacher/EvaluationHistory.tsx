import { useState, useEffect } from 'react';
import Layout from '../../components/layout/Layout';
import { Search, Download, Filter, Eye, ClipboardList } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function EvaluationHistory() {
  const [history, setHistory] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem('autoeval_history') || '[]');
    setHistory(stored);
  }, []);

  const filtered = history
    .filter(r => !search || r.usn?.toLowerCase().includes(search.toLowerCase()))
    .filter(r => filter === 'all' || r.status === filter);

  const getScore = (r: any) =>
    ((r.textSim * r.textWeight + r.diagramSim * r.diagramWeight) * r.marks).toFixed(2);

  const handleExport = () => {
    const csv = ['USN,Date,Max Marks,Text Sim,Diagram Sim,AI Score,Status',
      ...filtered.map(r => `${r.usn},${r.date?.slice(0, 10)},${r.marks},${(r.textSim * 100).toFixed(1)}%,${(r.diagramSim * 100).toFixed(1)}%,${getScore(r)},${r.status}`)
    ].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'evaluation_history.csv';
    a.click();
  };

  return (
    <Layout role="teacher" pageTitle="Evaluation History">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>Evaluation History</h1>
          <p>All evaluated answer sheets with AI-suggested scores.</p>
        </div>
        {history.length > 0 && (
          <button className="btn btn-outline" onClick={handleExport}><Download size={16} /> Export CSV</button>
        )}
      </div>

      <div className="card">
        {/* Filters */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
            <input className="form-input" style={{ paddingLeft: '36px' }} placeholder="Search by USN..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="form-input form-select" style={{ width: '180px' }} value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="pending_review">Pending Review</option>
            <option value="approved">Approved</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <ClipboardList size={40} />
            <h3>No evaluation records</h3>
            <p>{search ? 'No records match your search.' : 'Evaluate answer sheets to see records here.'}</p>
            {!search && <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => navigate('/teacher/upload')}>Upload Answer Sheet</button>}
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student USN</th>
                  <th>Date</th>
                  <th>Max Marks</th>
                  <th>Text Sim.</th>
                  <th>Diagram Sim.</th>
                  <th>AI Score</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r: any) => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 500 }}>{r.usn || '—'}</td>
                    <td>{r.date?.slice(0, 10) || '—'}</td>
                    <td>{r.marks}</td>
                    <td>{(r.textSim * 100).toFixed(1)}%</td>
                    <td>{(r.diagramSim * 100).toFixed(1)}%</td>
                    <td style={{ fontWeight: 600, color: '#2563A6' }}>{getScore(r)} / {r.marks}</td>
                    <td>
                      <span className={`badge ${r.status === 'approved' ? 'badge-green' : 'badge-yellow'}`}>
                        {r.status === 'approved' ? 'Approved' : 'Pending Review'}
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-ghost btn-sm"><Eye size={14} /></button>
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
