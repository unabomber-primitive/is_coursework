import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { projectService } from '../services/api';
import './Projects.css';

function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    sourceType: 'GIT',
    gitUrl: '',
  });
  const [selectedFile, setSelectedFile] = useState(null);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const data = await projectService.getAll();
      setProjects(data);
    } catch (error) {
      console.error('Failed to load projects', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.sourceType !== 'GIT' && !selectedFile) {
      alert('Please select a file to upload');
      return;
    }
    try {
      await projectService.create(formData, selectedFile);
      setShowForm(false);
      setFormData({ name: '', description: '', sourceType: 'GIT', gitUrl: '' });
      setSelectedFile(null);
      loadProjects();
    } catch (error) {
      alert('Failed to create project');
    }
  };

  const handleDelete = async (e, id, name) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm(`Delete project "${name}"? All its scans and findings will be lost.`)) return;
    try {
      await projectService.delete(id);
      loadProjects();
    } catch (error) {
      alert('Failed to delete project');
    }
  };

  const handleSourceTypeChange = (e) => {
    setFormData({ ...formData, sourceType: e.target.value });
    setSelectedFile(null);
  };

  const filtered = projects.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="container">Loading...</div>;

  return (
    <div className="container">
      <div className="header">
        <h1>Projects</h1>
        <button onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'New Project'}
        </button>
      </div>

      {showForm && (
        <div className="form-container">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Source Type</label>
              <select value={formData.sourceType} onChange={handleSourceTypeChange}>
                <option value="GIT">Git Repository</option>
                <option value="LOCAL">ZIP Archive</option>
                <option value="SBOM">SBOM File</option>
              </select>
            </div>

            {formData.sourceType === 'GIT' ? (
              <div className="form-group">
                <label>Repository URL</label>
                <input
                  type="url"
                  value={formData.gitUrl}
                  onChange={(e) => setFormData({ ...formData, gitUrl: e.target.value })}
                  placeholder="https://github.com/user/repo.git"
                  required
                />
              </div>
            ) : (
              <div className="form-group">
                <label>
                  {formData.sourceType === 'SBOM'
                    ? 'SBOM File (CycloneDX JSON/XML or SPDX)'
                    : 'Project ZIP Archive'}
                </label>
                <input
                  type="file"
                  accept={formData.sourceType === 'SBOM' ? '.json,.xml,.spdx' : '.zip'}
                  onChange={(e) => setSelectedFile(e.target.files[0] || null)}
                  required
                />
                {selectedFile && (
                  <span className="file-hint">{selectedFile.name}</span>
                )}
              </div>
            )}

            <button type="submit">Create Project</button>
          </form>
        </div>
      )}

      <div className="search-bar">
        <input
          type="text"
          placeholder="Search projects..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="projects-grid">
        {filtered.length === 0 ? (
          <p>{search ? 'No projects match your search.' : 'No projects found. Create your first project.'}</p>
        ) : (
          filtered.map((project) => (
            <div key={project.id} className="project-card-wrapper">
              <Link to={`/projects/${project.id}`} className="project-card">
                <div className="project-card-header">
                  <h3>{project.name}</h3>
                  <span className={`visibility-badge ${project.isPublic ? 'public' : 'private'}`}>
                    {project.isPublic ? 'Public' : 'Private'}
                  </span>
                </div>
                <p className="description">{project.description}</p>
                <div className="meta">
                  <span className="badge">{project.sourceType === 'LOCAL' ? 'ZIP' : project.sourceType}</span>
                  {project.owner && (
                    <span className="owner">{project.owner.username}</span>
                  )}
                  <span className="date">
                    {new Date(project.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </Link>
              <button
                className="project-delete-btn"
                title="Delete project"
                onClick={(e) => handleDelete(e, project.id, project.name)}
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

export default Projects;
