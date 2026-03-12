import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { engagementService } from '../services/api';
import './EngagementDetail.css';

function EngagementDetail() {
  const { id } = useParams();
  const [engagement, setEngagement] = useState(null);
  const [findings, setFindings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterSeverity, setFilterSeverity] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      const engagementData = await engagementService.getById(id);
      const findingsData = await engagementService.getFindings(id);
      setEngagement(engagementData);
      setFindings(findingsData);
    } catch (error) {
      console.error('Failed to load engagement', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredFindings = findings.filter((finding) => {
    if (filterSeverity !== 'ALL' && finding.vulnerability?.severity !== filterSeverity) {
      return false;
    }
    if (filterStatus !== 'ALL' && finding.status !== filterStatus) {
      return false;
    }
    return true;
  });

  const getSeverityClass = (severity) => {
    return `severity-${severity?.toLowerCase() || 'unknown'}`;
  };

  const getStatusClass = (status) => {
    return `status-${status?.toLowerCase().replace('_', '-') || 'unknown'}`;
  };

  if (loading) return <div className="container">Loading...</div>;
  if (!engagement) return <div className="container">Engagement not found</div>;

  return (
    <div className="container">
      <div className="breadcrumb">
        <Link to="/projects">Projects</Link> /
        <Link to={`/projects/${engagement.project?.id}`}> {engagement.project?.name}</Link> /
        Scan Results
      </div>

      <div className="engagement-info">
        <h1>Scan Results</h1>
        <p>Started: {new Date(engagement.startedAt).toLocaleString()}</p>
        {engagement.completedAt && (
          <p>Completed: {new Date(engagement.completedAt).toLocaleString()}</p>
        )}
        <div className="stats">
          <div className="stat">
            <span className="label">Total</span>
            <span className="value">{engagement.totalVulnerabilities}</span>
          </div>
          <div className="stat critical">
            <span className="label">Critical</span>
            <span className="value">{engagement.criticalCount}</span>
          </div>
          <div className="stat high">
            <span className="label">High</span>
            <span className="value">{engagement.highCount}</span>
          </div>
          <div className="stat medium">
            <span className="label">Medium</span>
            <span className="value">{engagement.mediumCount}</span>
          </div>
          <div className="stat low">
            <span className="label">Low</span>
            <span className="value">{engagement.lowCount}</span>
          </div>
        </div>
      </div>

      <div className="filters">
        <select value={filterSeverity} onChange={(e) => setFilterSeverity(e.target.value)}>
          <option value="ALL">All Severities</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="ALL">All Statuses</option>
          <option value="OPEN">Open</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="VERIFIED">Verified</option>
          <option value="FALSE_POSITIVE">False Positive</option>
          <option value="OUT_OF_SCOPE">Out of Scope</option>
          <option value="MITIGATED">Mitigated</option>
        </select>
      </div>

      <div className="findings-table">
        {filteredFindings.length === 0 ? (
          <p>No findings match the selected filters.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>CVE ID</th>
                <th>Dependency</th>
                <th>Installed</th>
                <th>Fixed</th>
                <th>Severity</th>
                <th>CVSS</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredFindings.map((finding) => (
                <tr key={finding.id}>
                  <td>
                    <Link to={`/findings/${finding.id}`} className="cve-link">
                      {finding.vulnerability?.cveId}
                    </Link>
                  </td>
                  <td>{finding.engagementDependency?.dependency?.name}</td>
                  <td>{finding.engagementDependency?.version}</td>
                  <td>{finding.fixedVersion || 'N/A'}</td>
                  <td>
                    <span className={`badge ${getSeverityClass(finding.vulnerability?.severity)}`}>
                      {finding.vulnerability?.severity}
                    </span>
                  </td>
                  <td>{finding.vulnerability?.cvssScore?.toFixed(1) || 'N/A'}</td>
                  <td>
                    <span className={`badge ${getStatusClass(finding.status)}`}>
                      {finding.status?.replace('_', ' ')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default EngagementDetail;
