import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import EngagementDetail from './pages/EngagementDetail';
import FindingDetail from './pages/FindingDetail';
import Users from './pages/Users';
import AuditLogs from './pages/AuditLogs';
import Vulnerabilities from './pages/Vulnerabilities';
import { authService } from './services/api';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const savedCreds = localStorage.getItem('authCreds');
    if (savedCreds) {
      const { username, password } = JSON.parse(savedCreds);
      try {
        await authService.login(username, password);
        const userData = await authService.getCurrentUser();
        setUser(userData);
        localStorage.setItem('userData', JSON.stringify(userData));
      } catch (error) {
        localStorage.removeItem('authCreds');
      }
    }
    setLoading(false);
  };

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('userData', JSON.stringify(userData));
    const authCreds = JSON.parse(localStorage.getItem('tempAuthCreds'));
    if (authCreds) {
      localStorage.setItem('authCreds', JSON.stringify(authCreds));
      localStorage.removeItem('tempAuthCreds');
    }
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout failed', error);
    }
    localStorage.removeItem('authCreds');
    localStorage.removeItem('userData');
    setUser(null);
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <BrowserRouter>
      {user ? (
        <div className="app">
          <nav className="navbar">
            <div className="nav-brand">SCA Vuln Mgmt</div>
            <div className="nav-links">
              <Link to="/projects">Projects</Link>
              <Link to="/vulnerabilities">Vulnerabilities</Link>
              {user.authorities?.some((a) => a.authority === 'ROLE_ADMIN') && (
                <>
                  <Link to="/users">Users</Link>
                  <Link to="/audit-logs">Audit Logs</Link>
                </>
              )}
            </div>
            <div className="nav-user">
              <span>{user.username}</span>
              <button onClick={handleLogout}>Logout</button>
            </div>
          </nav>
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Navigate to="/projects" />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/projects/:id" element={<ProjectDetail />} />
              <Route path="/engagements/:id" element={<EngagementDetail />} />
              <Route path="/findings/:id" element={<FindingDetail />} />
              <Route path="/vulnerabilities" element={<Vulnerabilities />} />
              <Route path="/users" element={<Users />} />
              <Route path="/audit-logs" element={<AuditLogs />} />
            </Routes>
          </main>
        </div>
      ) : (
        <Routes>
          <Route path="/" element={<Login onLogin={handleLogin} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      )}
    </BrowserRouter>
  );
}

export default App;
