import React, { useState, useEffect } from 'react';
import { adminService } from '../services/api';
import './AuditLogs.css';

function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    loadLogs();
  }, [page]);

  const loadLogs = async () => {
    try {
      const data = await adminService.getAuditLogs(page, 20);
      setLogs(data.content);
      setTotalPages(data.totalPages);
    } catch (error) {
      console.error('Failed to load audit logs', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="container">Loading...</div>;

  return (
    <div className="container">
      <h1>Audit Logs</h1>

      <div className="audit-table">
        <table>
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>User</th>
              <th>Entity</th>
              <th>Action</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td>{new Date(log.createdAt).toLocaleString()}</td>
                <td>{log.user?.username || 'System'}</td>
                <td>
                  {log.entityType} #{log.entityId}
                </td>
                <td>
                  <span className={`badge action-${log.action?.toLowerCase()}`}>
                    {log.action}
                  </span>
                </td>
                <td className="details-cell">
                  {log.oldValue && (
                    <div className="value-change">
                      <span className="old-value">Old: {log.oldValue}</span>
                      <span className="new-value">New: {log.newValue}</span>
                    </div>
                  )}
                  {!log.oldValue && log.newValue && (
                    <span className="new-value">{log.newValue}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <button onClick={() => setPage(page - 1)} disabled={page === 0}>
          Previous
        </button>
        <span>
          Page {page + 1} of {totalPages}
        </span>
        <button onClick={() => setPage(page + 1)} disabled={page >= totalPages - 1}>
          Next
        </button>
      </div>
    </div>
  );
}

export default AuditLogs;
