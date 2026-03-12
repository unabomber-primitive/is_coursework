import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { projectService, engagementService } from '../services/api';
import './ProjectDetail.css';

function originalName(storedPath) {
  if (!storedPath) return '';
  const filename = storedPath.split('/').pop();
  return filename.length > 37 ? filename.substring(37) : filename;
}

function ProjectDetail() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [engagements, setEngagements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editData, setEditData] = useState(null);
  const [editFile, setEditFile] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const pollRef = useRef(null);

  useEffect(() => {
    const userData = localStorage.getItem('userData');
    if (userData) {
      try {
        const parsed = JSON.parse(userData);
        setIsAdmin(parsed.authorities?.some((a) => a.authority === 'ROLE_ADMIN'));
      } catch (_) {}
    }
    loadData();
    return () => clearInterval(pollRef.current);
  }, [id]);

  useEffect(() => {
    clearInterval(pollRef.current);
    const hasActive = engagements.some(
      (e) => e.status === 'RUNNING' || e.status === 'PENDING'
    );
    if (hasActive) {
      pollRef.current = setInterval(loadData, 3000);
    }
  }, [engagements]);

  const loadData = async () => {
    try {
      const projectData = await projectService.getById(id);
      const engagementsData = await engagementService.getProjectEngagements(id);
      setProject(projectData);
      setEditData({
        name: projectData.name,
        description: projectData.description || '',
        sourceType: projectData.sourceType,
        gitUrl: projectData.sourceType === 'GIT' ? projectData.sourcePath : '',
      });
      setEngagements(engagementsData);
    } catch (error) {
      console.error('Failed to load project', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartScan = async () => {
    setScanning(true);
    try {
      await engagementService.startScan(id);
      loadData();
    } catch (error) {
      alert('Failed to start scan');
    } finally {
      setScanning(false);
    }
  };

  const handleDeleteEngagement = async (e, engagementId) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm('Delete this scan? All its findings will be removed.')) return;
    try {
      await engagementService.delete(engagementId);
      loadData();
    } catch (error) {
      alert('Failed to delete scan');
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const updated = await projectService.update(id, editData, editFile);
      setProject(updated);
      setShowEditForm(false);
      setEditFile(null);
    } catch (error) {
      alert('Failed to update project');
    }
  };

  const handleToggleVisibility = async () => {
    try {
      const updated = await projectService.updateVisibility(id, !project.isPublic);
      setProject(updated);
    } catch (error) {
      alert('Failed to update visibility');
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'COMPLETED': return 'status-completed';
      case 'RUNNING': return 'status-running';
      case 'FAILED': return 'status-failed';
      default: return 'status-pending';
    }
  };

  const getSeverityColor = (count, severity) => {
    if (count === 0) return '';
    switch (severity) {
      case 'critical': return 'severity-critical';
      case 'high': return 'severity-high';
      case 'medium': return 'severity-medium';
      default: return 'severity-low';
    }
  };

  if (loading) return <div className="container">Loading...</div>;
  if (!project) return <div className="container">Project not found</div>;

  const hasActiveScans = engagements.some(
    (e) => e.status === 'RUNNING' || e.status === 'PENDING'
  );

  return (
    <div className="container">
      <div className="breadcrumb">
        <Link to="/projects">Projects</Link> / {project.name}
      </div>

      <div className="project-header">
        <div>
          <div className="project-title-row">
            <h1>{project.name}</h1>
            <span className={`visibility-badge ${project.isPublic ? 'public' : 'private'}`}>
              {project.isPublic ? 'Public' : 'Private'}
            </span>
          </div>
          <p>{project.description}</p>
          <div className="project-info">
            <span className="badge">{project.sourceType === 'LOCAL' ? 'ZIP' : project.sourceType}</span>
            {project.sourceType === 'GIT' ? (
              <span className="path">{project.sourcePath}</span>
            ) : (
              <span className="path">{originalName(project.sourcePath)}</span>
            )}
            {project.owner && <span className="owner-label">Owner: {project.owner.username}</span>}
          </div>
        </div>
        <div className="project-actions">
          {isAdmin && (
            <button className="btn-secondary" onClick={handleToggleVisibility}>
              {project.isPublic ? 'Make Private' : 'Make Public'}
            </button>
          )}
          <button className="btn-secondary" onClick={() => setShowEditForm(!showEditForm)}>
            {showEditForm ? 'Cancel Edit' : 'Edit Project'}
          </button>
          <button onClick={handleStartScan} disabled={scanning || hasActiveScans}>
            {scanning ? 'Starting...' : hasActiveScans ? 'Scan Running...' : 'Run Scan'}
          </button>
        </div>
      </div>

      {showEditForm && editData && (
        <div className="form-container">
          <h3>Edit Project</h3>
          <form onSubmit={handleEditSubmit}>
            <div className="form-group">
              <label>Name</label>
              <input
                type="text"
                value={editData.name}
                onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea
                value={editData.description}
                onChange={(e) => setEditData({ ...editData, description: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Source Type</label>
              <select
                value={editData.sourceType}
                onChange={(e) => { setEditData({ ...editData, sourceType: e.target.value }); setEditFile(null); }}
              >
                <option value="GIT">Git Repository</option>
                <option value="LOCAL">ZIP Archive</option>
                <option value="SBOM">SBOM File</option>
              </select>
            </div>

            {editData.sourceType === 'GIT' ? (
              <div className="form-group">
                <label>Repository URL</label>
                <input
                  type="url"
                  value={editData.gitUrl}
                  onChange={(e) => setEditData({ ...editData, gitUrl: e.target.value })}
                  placeholder="https://github.com/user/repo.git"
                  required
                />
              </div>
            ) : (
              <div className="form-group">
                <label>
                  {editData.sourceType === 'SBOM'
                    ? 'SBOM File (leave empty to keep current)'
                    : 'ZIP Archive (leave empty to keep current)'}
                </label>
                <input
                  type="file"
                  accept={editData.sourceType === 'SBOM' ? '.json,.xml,.spdx' : '.zip'}
                  onChange={(e) => setEditFile(e.target.files[0] || null)}
                />
                {editFile ? (
                  <span className="file-hint">{editFile.name}</span>
                ) : (
                  <span className="file-hint">Current: {originalName(project.sourcePath)}</span>
                )}
              </div>
            )}
            <button type="submit">Save Changes</button>
          </form>
        </div>
      )}

      <div className="section-header">
        <h2>Scan History</h2>
        {hasActiveScans && <span className="polling-indicator">Auto-refreshing...</span>}
      </div>

      <div className="engagements-list">
        {engagements.length === 0 ? (
          <p>No scans yet. Run your first scan.</p>
        ) : (
          engagements.map((engagement) => (
            <div key={engagement.id} className="engagement-row">
              <Link to={`/engagements/${engagement.id}`} className="engagement-card">
                <div className="engagement-header">
                  <span className="date">
                    {new Date(engagement.startedAt).toLocaleString()}
                  </span>
                  <span className={`status ${getStatusClass(engagement.status)}`}>
                    {engagement.status}
                  </span>
                </div>
                {engagement.status === 'COMPLETED' && (
                  <div className="vulnerability-stats">
                    <span className={getSeverityColor(engagement.criticalCount, 'critical')}>
                      Critical: {engagement.criticalCount}
                    </span>
                    <span className={getSeverityColor(engagement.highCount, 'high')}>
                      High: {engagement.highCount}
                    </span>
                    <span className={getSeverityColor(engagement.mediumCount, 'medium')}>
                      Medium: {engagement.mediumCount}
                    </span>
                    <span className={getSeverityColor(engagement.lowCount, 'low')}>
                      Low: {engagement.lowCount}
                    </span>
                  </div>
                )}
                {engagement.status === 'FAILED' && (
                  <div className="error-message">{engagement.errorMessage}</div>
                )}
              </Link>
              <button
                className="engagement-delete-btn"
                title="Delete scan"
                onClick={(e) => handleDeleteEngagement(e, engagement.id)}
                >
                ✕
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default ProjectDetail;
