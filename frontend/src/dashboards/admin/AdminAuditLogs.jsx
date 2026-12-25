import { useEffect, useState } from 'react';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable';

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    api.get('/admin/audit-logs').then((res) => setLogs(res.data.logs || []));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">System Audit Logs</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Immutable record of authentication, academic mutations, and administrative actions.</p>
      </div>

      <DataTable
        rows={logs}
        searchKeys={['action', 'entity_type', 'full_name', 'username']}
        searchPlaceholder="Search action, actor, or entity..."
        columns={[
          { key: 'created_at', label: 'Timestamp', sortable: true, render: (r) => new Date(r.created_at).toLocaleString() },
          { key: 'action', label: 'Action', sortable: true, render: (r) => <span className="font-bold text-brand-600">{r.action}</span> },
          { key: 'full_name', label: 'Actor', render: (r) => r.full_name || r.username || 'System' },
          { key: 'entity_type', label: 'Entity' },
          { key: 'entity_id', label: 'Target ID' },
          { key: 'ip_address', label: 'IP Address' },
        ]}
      />
    </div>
  );
}
