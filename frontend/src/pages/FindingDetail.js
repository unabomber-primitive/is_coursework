import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { findingService } from '../services/api';
import './FindingDetail.css';

function FindingDetail() {
  const { id } = useParams();
  const [finding, setFinding] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newStatus, setNewStatus] = useState('');
  const [statusComment, setStatusComment] = useState('');
  const [newComment, setNewComment] = useState('');
  const [refsOpen, setRefsOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      const findingData = await findingService.getById(id);
      const commentsData = await findingService.getComments(id);
      setFinding(findingData);
      setComments(commentsData);
      setNewStatus(findingData.status);
    } catch (error) {
      console.error('Failed to load finding', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (
      (newStatus === 'FALSE_POSITIVE' || newStatus === 'OUT_OF_SCOPE') &&
      !statusComment.trim()
    ) {
      alert('Comment is required for FALSE_POSITIVE and OUT_OF_SCOPE statuses');
      return;
    }
    try {
      await findingService.updateStatus(id, newStatus, statusComment);
      setStatusComment('');
      loadData();
    } catch (error) {
      alert('Failed to update status');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      await findingService.addComment(id, newComment);
      setNewComment('');
      loadData();
    } catch (error) {
      alert('Failed to add comment');
    }
  };

  if (loading) return <div className="container">Loading...</div>;
  if (!finding) return <div className="container">Finding not found</div>;

  const vulnerability = finding.vulnerability;
  const dependency = finding.engagementDependency?.dependency;
  const engagement = finding.engagement;
  const project = engagement?.project;

  const references = vulnerability?.references
    ? vulnerability.references.split(',').map((r) => r.trim()).filter(Boolean)
    : [];

  return (
    <div className="container">
      <div className="breadcrumb">
        {project ? (
          <>
            <Link to="/projects">Projects</Link>
            {' / '}
            <Link to={`/projects/${project.id}`}>{project.name}</Link>
            {' / '}
            <Link to={`/engagements/${engagement?.id}`}>
              Scan {engagement?.startedAt ? new Date(engagement.startedAt).toLocaleDateString() : engagement?.id}
            </Link>
            {' / '}
            {vulnerability?.cveId}
          </>
        ) : (
          <>
            <Link to="/projects">Projects</Link>
            {' / '}
            <Link to={`/engagements/${engagement?.id}`}>Scan Results</Link>
            {' / '}
            {vulnerability?.cveId}
          </>
        )}
      </div>

      <div className="finding-header">
        <h1>{vulnerability?.cveId}</h1>
        <span className={`badge severity-${vulnerability?.severity?.toLowerCase()}`}>
          {vulnerability?.severity}
        </span>
      </div>

      <div className="finding-details">
        <div className="detail-section">
          <h2>Vulnerability Details</h2>
          <div className="detail-grid">
            <div className="detail-item">
              <span className="label">Title</span>
              <span className="value">{vulnerability?.title || 'N/A'}</span>
            </div>
            <div className="detail-item">
              <span className="label">CVSS Score</span>
              <span className="value">{vulnerability?.cvssScore?.toFixed(1) || 'N/A'}</span>
            </div>
            <div className="detail-item">
              <span className="label">Published Date</span>
              <span className="value">
                {vulnerability?.publishedDate
                  ? new Date(vulnerability.publishedDate).toLocaleDateString()
                  : 'N/A'}
              </span>
            </div>
          </div>
          <div className="description">
            <span className="label">Description</span>
            <p>{vulnerability?.description || 'No description available'}</p>
          </div>
          {references.length > 0 && (
            <div className="references-section">
              <button
                className="refs-toggle"
                onClick={() => setRefsOpen((o) => !o)}
              >
                {refsOpen ? '▾' : '▸'} References ({references.length})
              </button>
              {refsOpen && (
                <ul className="refs-list">
                  {references.map((ref, i) => (
                    <li key={i}>
                      <a href={ref} target="_blank" rel="noopener noreferrer">
                        {ref}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="detail-section">
          <h2>Context</h2>
          <div className="detail-grid">
            {project && (
              <div className="detail-item">
                <span className="label">Project</span>
                <Link to={`/projects/${project.id}`} className="context-link">
                  {project.name}
                </Link>
              </div>
            )}
            {engagement && (
              <div className="detail-item">
                <span className="label">Scan (Engagement)</span>
                <Link to={`/engagements/${engagement.id}`} className="context-link">
                  {engagement.startedAt
                    ? new Date(engagement.startedAt).toLocaleString()
                    : `#${engagement.id}`}
                </Link>
              </div>
            )}
            <div className="detail-item">
              <span className="label">Package</span>
              <span className="value">{dependency?.name}</span>
            </div>
            <div className="detail-item">
              <span className="label">Installed Version</span>
              <span className="value mono">{finding.engagementDependency?.version}</span>
            </div>
            <div className="detail-item">
              <span className="label">Fixed Version</span>
              <span className="value mono">{finding.fixedVersion || 'N/A'}</span>
            </div>
          </div>
        </div>

        <div className="detail-section">
          <h2>Status Management</h2>
          <form onSubmit={handleStatusUpdate}>
            <div className="form-group">
              <label>Current Status</label>
              <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                <option value="OPEN">Open</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="VERIFIED">Verified</option>
                <option value="FALSE_POSITIVE">False Positive</option>
                <option value="OUT_OF_SCOPE">Out of Scope</option>
              </select>
            </div>
            {(newStatus === 'FALSE_POSITIVE' || newStatus === 'OUT_OF_SCOPE') && (
              <div className="form-group">
                <label>Comment (required)</label>
                <textarea
                  value={statusComment}
                  onChange={(e) => setStatusComment(e.target.value)}
                  placeholder="Explain why this finding is marked as false positive or out of scope"
                  required
                />
              </div>
            )}
            <button type="submit">Update Status</button>
          </form>
        </div>

        <div className="detail-section">
          <h2>Comments</h2>
          <div className="comments-list">
            {comments.length === 0 ? (
              <p>No comments yet.</p>
            ) : (
              comments.map((comment) => (
                <div key={comment.id} className="comment">
                  <div className="comment-header">
                    <span className="author">{comment.user?.username || 'System'}</span>
                    <span className="date">{new Date(comment.createdAt).toLocaleString()}</span>
                  </div>
                  <div className="comment-text">{comment.text}</div>
                </div>
              ))
            )}
          </div>
          <form onSubmit={handleAddComment} className="comment-form">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a comment..."
              rows="3"
            />
            <button type="submit">Add Comment</button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default FindingDetail;
