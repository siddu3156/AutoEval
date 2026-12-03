import Layout from '../../components/layout/Layout';
import { Users, PlusCircle } from 'lucide-react';

export default function TeacherManagement() {
  return (
    <Layout role="admin" pageTitle="Teacher Management">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>Teachers</h1>
          <p>Manage registered teacher accounts.</p>
        </div>
        <button className="btn btn-primary" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <PlusCircle size={16} /> Add Teacher
        </button>
      </div>

      <div className="card">
        <div className="empty-state">
          <Users size={40} />
          <h3>No teachers registered</h3>
          <p>Connect the backend teacher management API to display teacher records.</p>
        </div>
      </div>
    </Layout>
  );
}
