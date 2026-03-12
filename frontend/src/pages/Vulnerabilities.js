import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { projectService, findingService } from '../services/api';
import './Vulnerabilities.css';

const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'UNKNOWN'];
const STATUSES = ['OPEN', 'UNDER_REVIEW', 'VERIFIED', 'FALSE_POSITIVE', 'OUT_OF_SCOPE', 'MITIGATED'];
const SEV_ORDER = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3, UNKNOWN: 4 };
const PAGE_SIZE = 25;

function Vulnerabilities() {
  const [projects, setProjects] = useState([]);
  const [findings, setFindings] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingFindings, setLoadingFindings] = useState(false);

  const [selectedProjects, setSelectedProjects] = useState([]);
  const [selectedSeverities, setSelectedSeverities] = useState([]);
  const [selectedStatuses, setSelectedStatuses] = useState([]);

  const [sortField, setSortField] = useState('severity');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    projectService.getAll().then(setProjects).catch(() => {}).finally(() => setLoadingProjects(false));
  }, []);

  const handleSearch = async () => {
    if (selectedProjects.length === 0) {
      alert('Select at least one project');
      return;
    }
    setLoadingFindings(true);
    setPage(0);
    try {
      const data = await findingService.search(selectedProjects, selectedSeverities, selectedStatuses);
      setFindings(data);
    } catch (error) {
      alert('Failed to load vulnerabilities');
    } finally {
      setLoadingFindings(false);
    }
  };

  const toggleProject = (id) =>
    setSelectedProjects((prev) => prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]);

  const toggleAll = () =>
    setSelectedProjects(selectedProjects.length === projects.length ? [] : projects.map((p) => p.id));

  const toggleSeverity = (s) =>
    setSelectedSeverities((prev) => prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]);

  const toggleStatus = (s) =>
    setSelectedStatuses((prev) => prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
    setPage(0);
  };

  const sortIcon = (field) => {
    if (sortField !== field) return ' ↕';
    return sortDir === 'asc' ? ' ↑' : ' ↓';
  };

  const sorted = [...findings].sort((a, b) => {
    let av, bv;
    switch (sortField) {
      case 'severity':
        av = SEV_ORDER[a.vulnerability?.severity] ?? 99;
        bv = SEV_ORDER[b.vulnerability?.severity] ?? 99;
        break;
      case 'cvss':
        av = a.vulnerability?.cvssScore ?? -1;
        bv = b.vulnerability?.cvssScore ?? -1;
        break;
      case 'cve':
        av = a.vulnerability?.cveId ?? '';
        bv = b.vulnerability?.cveId ?? '';
        break;
      case 'package':
        av = a.engagementDependency?.dependency?.name ?? '';
        bv = b.engagementDependency?.dependency?.name ?? '';
        break;
      case 'project':
        av = a.engagement?.project?.name ?? '';
        bv = b.engagement?.project?.name ?? '';
        break;
      case 'status':
        av = a.status ?? '';
        bv = b.status ?? '';
        break;
      default:
        return 0;
    }
    if (av < bv) return sortDir === 'asc' ? -1 : 1;
    if (av > bv) return sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? sorted.filter((f) =>
        (f.vulnerability?.cveId || '').toLowerCase().includes(q) ||
        (f.engagementDependency?.dependency?.name || '').toLowerCase().includes(q)
      )
    : sorted;

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const getSevClass = (s) => ({ CRITICAL: 'sev-critical', HIGH: 'sev-high', MEDIUM: 'sev-medium', LOW: 'sev-low' }[s] || 'sev-unknown');
  const getStClass = (s) => ({ OPEN: 'st-open', UNDER_REVIEW: 'st-review', VERIFIED: 'st-verified', MITIGATED: 'st-mitigated', FALSE_POSITIVE: 'st-fp', OUT_OF_SCOPE: 'st-oos' }[s] || '');

  return (
    <div className="container">
      <div className="header">
        <h1>Vulnerabilities</h1>
      </div>

      <div className="vuln-filters">
        <div className="filter-section">
          <div className="filter-label">
            Projects
            <button className="btn-link" onClick={toggleAll}>
              {selectedProjects.length === projects.length ? 'Deselect all' : 'Select all'}
            </button>
          </div>
          {loadingProjects ? (
            <span>Loading...</span>
          ) : (
            <div className="checkboxes">
              {projects.map((p) => (
                <label key={p.id} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={selectedProjects.includes(p.id)}
                    onChange={() => toggleProject(p.id)}
                  />
                  {p.name}
                  {p.owner && <span className="owner-tag">{p.owner.username}</span>}
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="filter-section">
          <div className="filter-label">Severity</div>
          <div className="checkboxes horizontal">
            {SEVERITIES.map((s) => (
              <label key={s} className={`sev-chip ${getSevClass(s)} ${selectedSeverities.includes(s) ? 'selected' : ''}`}>
                <input type="checkbox" checked={selectedSeverities.includes(s)} onChange={() => toggleSeverity(s)} style={{ display: 'none' }} />
                {s}
              </label>
            ))}
          </div>
        </div>

        <div className="filter-section">
          <div className="filter-label">Status</div>
          <div className="checkboxes horizontal">
            {STATUSES.map((s) => (
              <label key={s} className={`status-chip ${getStClass(s)} ${selectedStatuses.includes(s) ? 'selected' : ''}`}>
                <input type="checkbox" checked={selectedStatuses.includes(s)} onChange={() => toggleStatus(s)} style={{ display: 'none' }} />
                {s.replace('_', ' ')}
              </label>
            ))}
          </div>
        </div>

        <button className="search-btn" onClick={handleSearch} disabled={loadingFindings}>
          {loadingFindings ? 'Loading...' : 'Search'}
        </button>
      </div>

      {findings.length > 0 && (
        <div className="search-bar">
          <input
            type="text"
            placeholder="Filter by CVE ID or package name..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(0); }}
          />
        </div>
      )}

      {findings.length > 0 && (
        <div className="results-bar">
          <span>{filtered.length} finding{filtered.length !== 1 ? 's' : ''}{q ? ` matching "${searchQuery}"` : ''}</span>
          {totalPages > 1 && (
            <div className="pagination">
              <button onClick={() => setPage(0)} disabled={page === 0}>«</button>
              <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>‹</button>
              <span>{page + 1} / {totalPages}</span>
              <button onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}>›</button>
              <button onClick={() => setPage(totalPages - 1)} disabled={page >= totalPages - 1}>»</button>
            </div>
          )}
        </div>
      )}

      {findings.length > 0 && (
        <div className="vuln-table-wrapper">
          <table className="vuln-table">
            <thead>
              <tr>
                <th className="sortable" onClick={() => handleSort('cve')}>CVE ID{sortIcon('cve')}</th>
                <th className="sortable" onClick={() => handleSort('severity')}>Severity{sortIcon('severity')}</th>
                <th className="sortable" onClick={() => handleSort('cvss')}>CVSS{sortIcon('cvss')}</th>
                <th className="sortable" onClick={() => handleSort('package')}>Package{sortIcon('package')}</th>
                <th>Installed</th>
                <th>Fixed In</th>
                <th className="sortable" onClick={() => handleSort('project')}>Project{sortIcon('project')}</th>
                <th className="sortable" onClick={() => handleSort('status')}>Status{sortIcon('status')}</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((f) => (
                <tr key={f.id}>
                  <td>
                    <Link to={`/findings/${f.id}`} className="cve-link">
                      {f.vulnerability.cveId}
                    </Link>
                  </td>
                  <td>
                    <span className={`sev-badge ${getSevClass(f.vulnerability.severity)}`}>
                      {f.vulnerability.severity}
                    </span>
                  </td>
                  <td>{f.vulnerability.cvssScore ?? '—'}</td>
                  <td>{f.engagementDependency?.dependency?.name}</td>
                  <td className="mono">{f.engagementDependency?.version}</td>
                  <td className="mono">{f.fixedVersion || '—'}</td>
                  <td>
                    {f.engagement?.project ? (
                      <Link to={`/projects/${f.engagement.project.id}`} className="proj-link">
                        {f.engagement.project.name}
                      </Link>
                    ) : '—'}
                  </td>
                  <td>
                    <span className={`status-badge ${getStClass(f.status)}`}>
                      {f.status.replace('_', ' ')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {findings.length > 0 && totalPages > 1 && (
        <div className="pagination-bottom">
          <button onClick={() => setPage(0)} disabled={page === 0}>«</button>
          <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>‹ Prev</button>
          <span>Page {page + 1} of {totalPages}</span>
          <button onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}>Next ›</button>
          <button onClick={() => setPage(totalPages - 1)} disabled={page >= totalPages - 1}>»</button>
        </div>
      )}

      {!loadingFindings && findings.length === 0 && selectedProjects.length > 0 && (
        <p className="empty-msg">No findings match your filters.</p>
      )}
      {!loadingFindings && findings.length > 0 && filtered.length === 0 && (
        <p className="empty-msg">No findings match your search query.</p>
      )}
      {selectedProjects.length === 0 && (
        <p className="empty-msg">Select one or more projects and click Search.</p>
      )}
    </div>
  );
}

export default Vulnerabilities;
