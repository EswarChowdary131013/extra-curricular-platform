import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './CoordinatorDashboard.css';

const CoordinatorDashboard = () => {
  const [user, setUser] = useState(null);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [users, setUsers] = useState([]);
  const [students, setStudents] = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [activeTab, setActiveTab] = useState('approvals');
  const [loading, setLoading] = useState(true);
  const [showAddPoints, setShowAddPoints] = useState(false);
  const navigate = useNavigate();

  const [pointsForm, setPointsForm] = useState({
    studentId: '',
    points: 10,
    reason: ''
  });

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/');
      return;
    }

    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    setUser(userData);

    fetchData(token);
  }, [navigate]);

  const fetchData = async (token) => {
    try {
      const [pendingRes, usersRes, statsRes, studentsRes] = await Promise.all([
        axios.get('/api/roles/pending-requests', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('/api/users?role=admin&role=coordinator', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('/api/users/stats/overview', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('/api/users?role=student', { headers: { Authorization: `Bearer ${token}` } })
      ]);

      setPendingRequests(pendingRes.data.pendingRequests);
      setUsers(usersRes.data.users);
      setAnalytics(statsRes.data);
      setStudents(studentsRes.data.users);
    } catch (error) {
      console.error('Error fetching data:', error);
      if (error.response?.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (userId) => {
    const token = localStorage.getItem('token');
    try {
      await axios.post(`/api/roles/approve/${userId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData(token);
    } catch (error) {
      alert(error.response?.data?.message || 'Error approving user');
    }
  };

  const handleReject = async (userId) => {
    const token = localStorage.getItem('token');
    try {
      await axios.post(`/api/roles/reject/${userId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData(token);
    } catch (error) {
      alert(error.response?.data?.message || 'Error rejecting user');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const handleAddPoints = async () => {
    const token = localStorage.getItem('token');
    try {
      await axios.post('/api/users/add-points', pointsForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Points added successfully!');
      setShowAddPoints(false);
      setPointsForm({ studentId: '', points: 10, reason: '' });
      fetchData(token);
    } catch (error) {
      alert(error.response?.data?.message || 'Error adding points');
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="coordinator-dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <h1>Coordinator Dashboard</h1>
          <div className="user-info">
            <span>Welcome, {user?.name}</span>
            <button onClick={handleLogout} className="logout-btn">Logout</button>
          </div>
        </div>
      </header>

      <nav className="dashboard-nav">
        <button
          className={activeTab === 'approvals' ? 'active' : ''}
          onClick={() => setActiveTab('approvals')}
        >
          Role Approvals
        </button>
        <button
          className={activeTab === 'users' ? 'active' : ''}
          onClick={() => setActiveTab('users')}
        >
          User Management
        </button>
        <button
          className={activeTab === 'points' ? 'active' : ''}
          onClick={() => setActiveTab('points')}
        >
          Points Management
        </button>
        <button
          className={activeTab === 'analytics' ? 'active' : ''}
          onClick={() => setActiveTab('analytics')}
        >
          Analytics
        </button>
      </nav>

      <main className="dashboard-content">
        {activeTab === 'approvals' && (
          <div className="tab-content">
            <div className="tab-header">
              <h2>Pending Role Approvals</h2>
              <span className="pending-count">{pendingRequests.length} pending</span>
            </div>

            {pendingRequests.length === 0 ? (
              <div className="empty-state">
                <p>No pending role approval requests.</p>
              </div>
            ) : (
              <div className="requests-list">
                {pendingRequests.map(request => (
                  <div key={request._id} className="request-item">
                    <div className="request-info">
                      <h3>{request.name}</h3>
                      <p>{request.email}</p>
                      <span className="role-badge">{request.role}</span>
                      <span className="request-date">
                        Requested: {new Date(request.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="request-actions">
                      <button
                        onClick={() => handleApprove(request._id)}
                        className="approve-btn"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleReject(request._id)}
                        className="reject-btn"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'users' && (
          <div className="tab-content">
            <h2>User Management</h2>
            <div className="users-list">
              {users.map(user => (
                <div key={user._id} className="user-item">
                  <div className="user-info">
                    <h3>{user.name}</h3>
                    <p>{user.email}</p>
                    <div className="user-meta">
                      <span className="role-badge">{user.role}</span>
                      <span className={`status-badge ${user.roleStatus}`}>
                        {user.roleStatus}
                      </span>
                      {user.points !== undefined && (
                        <span className="points">Points: {user.points}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'points' && (
          <div className="tab-content">
            <div className="tab-header">
              <h2>Points Management</h2>
              <button
                onClick={() => setShowAddPoints(true)}
                className="add-points-btn"
              >
                Add Points
              </button>
            </div>

            <div className="students-list">
              {students.map(student => (
                <div key={student._id} className="student-item">
                  <div className="student-info">
                    <h3>{student.name}</h3>
                    <p>{student.email}</p>
                    <div className="student-meta">
                      <span className="points-display">Points: {student.points || 0}</span>
                    </div>
                  </div>
                  <div className="student-actions">
                    <button
                      onClick={() => {
                        setPointsForm({ ...pointsForm, studentId: student._id });
                        setShowAddPoints(true);
                      }}
                      className="add-points-btn-small"
                    >
                      Add Points
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="tab-content">
            <h2>System Analytics</h2>
            <div className="analytics-grid">
              <div className="analytics-card">
                <h3>Total Users</h3>
                <div className="metric">{analytics.totalUsers || 0}</div>
              </div>
              <div className="analytics-card">
                <h3>Students</h3>
                <div className="metric">{analytics.students || 0}</div>
              </div>
              <div className="analytics-card">
                <h3>Admins</h3>
                <div className="metric">{analytics.admins || 0}</div>
              </div>
              <div className="analytics-card">
                <h3>Coordinators</h3>
                <div className="metric">{analytics.coordinators || 0}</div>
              </div>
              <div className="analytics-card">
                <h3>Pending Approvals</h3>
                <div className="metric">{analytics.pendingApprovals || 0}</div>
              </div>
              <div className="analytics-card">
                <h3>Total Points Awarded</h3>
                <div className="metric">{analytics.totalPoints || 0}</div>
              </div>
            </div>
          </div>
        )}

        {showAddPoints && (
          <div className="modal-overlay">
            <div className="modal-content">
              <h3>Add Points to Student</h3>
              <form onSubmit={(e) => { e.preventDefault(); handleAddPoints(); }}>
                <div className="form-group">
                  <label>Select Student:</label>
                  <select
                    value={pointsForm.studentId}
                    onChange={(e) => setPointsForm({ ...pointsForm, studentId: e.target.value })}
                    required
                  >
                    <option value="">Choose a student...</option>
                    {students.map(student => (
                      <option key={student._id} value={student._id}>
                        {student.name} ({student.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Points:</label>
                  <input
                    type="number"
                    min="1"
                    value={pointsForm.points}
                    onChange={(e) => setPointsForm({ ...pointsForm, points: parseInt(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Reason (optional):</label>
                  <textarea
                    value={pointsForm.reason}
                    onChange={(e) => setPointsForm({ ...pointsForm, reason: e.target.value })}
                    placeholder="Enter reason for adding points..."
                  />
                </div>
                <div className="modal-actions">
                  <button type="button" onClick={() => setShowAddPoints(false)} className="cancel-btn">
                    Cancel
                  </button>
                  <button type="submit" className="submit-btn">
                    Add Points
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default CoordinatorDashboard;
