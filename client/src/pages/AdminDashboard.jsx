import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const [user, setUser] = useState(null);
  const [activities, setActivities] = useState([]);
  const [events, setEvents] = useState([]);
  const [students, setStudents] = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [activeTab, setActiveTab] = useState('overview');
  const [showCreateActivity, setShowCreateActivity] = useState(false);
  const [showCreateEvent, setShowCreateEvent] = useState(false);
  const [showAddPoints, setShowAddPoints] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const [activityForm, setActivityForm] = useState({
    name: '',
    description: '',
    category: 'sports',
    maxCapacity: 50,
    pointsPerAttendance: 10
  });

  const [eventForm, setEventForm] = useState({
    activityId: '',
    title: '',
    description: '',
    date: '',
    time: '',
    location: '',
    capacity: 50,
    pointsPerEvent: 10
  });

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
      const [activitiesRes, eventsRes, studentsRes] = await Promise.all([
        axios.get('/api/activities', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('/api/events/activity/all', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('/api/users?role=student', { headers: { Authorization: `Bearer ${token}` } })
      ]);

      setActivities(activitiesRes.data.activities);
      setEvents(eventsRes.data.events || []);
      setStudents(studentsRes.data.users || []);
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

  const handleCreateActivity = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');

    try {
      await axios.post('/api/activities', activityForm, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setActivityForm({
        name: '',
        description: '',
        category: 'sports',
        maxCapacity: 50,
        pointsPerAttendance: 10
      });
      setShowCreateActivity(false);
      fetchData(token);
    } catch (error) {
      alert(error.response?.data?.message || 'Error creating activity');
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');

    try {
      await axios.post('/api/events', eventForm, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setEventForm({
        activityId: '',
        title: '',
        description: '',
        date: '',
        time: '',
        location: '',
        capacity: 50,
        pointsPerEvent: 10
      });
      setShowCreateEvent(false);
      fetchData(token);
    } catch (error) {
      alert(error.response?.data?.message || 'Error creating event');
    }
  };

  const handleAddPoints = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');

    try {
      await axios.post('/api/users/add-points', pointsForm, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setPointsForm({
        studentId: '',
        points: 10,
        reason: ''
      });
      setShowAddPoints(false);
      fetchData(token);
      alert('Points added successfully!');
    } catch (error) {
      alert(error.response?.data?.message || 'Error adding points');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="admin-dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <h1>Admin Dashboard</h1>
          <div className="user-info">
            <span>Welcome, {user?.name}</span>
            <button onClick={handleLogout} className="logout-btn">Logout</button>
          </div>
        </div>
      </header>

      <nav className="dashboard-nav">
        <button
          className={activeTab === 'overview' ? 'active' : ''}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={activeTab === 'activities' ? 'active' : ''}
          onClick={() => setActiveTab('activities')}
        >
          Activities
        </button>
        <button
          className={activeTab === 'events' ? 'active' : ''}
          onClick={() => setActiveTab('events')}
        >
          Events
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
        {activeTab === 'overview' && (
          <div className="tab-content">
            <h2>Dashboard Overview</h2>
            <div className="overview-grid">
              <div className="overview-card">
                <h3>Total Activities</h3>
                <div className="metric">{activities.length}</div>
              </div>
              <div className="overview-card">
                <h3>Total Events</h3>
                <div className="metric">{events.length}</div>
              </div>
              <div className="overview-card">
                <h3>Total Students</h3>
                <div className="metric">{students.length}</div>
              </div>
              <div className="overview-card">
                <h3>Total Enrollments</h3>
                <div className="metric">
                  {activities.reduce((sum, activity) => sum + activity.currentEnrollment, 0)}
                </div>
              </div>
            </div>

            <div className="quick-actions">
              <h3>Quick Actions</h3>
              <div className="action-buttons">
                <button onClick={() => setShowCreateActivity(true)} className="action-btn">
                  Create Activity
                </button>
                <button onClick={() => setShowCreateEvent(true)} className="action-btn">
                  Create Event
                </button>
                <button onClick={() => setShowAddPoints(true)} className="action-btn">
                  Add Points
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'points' && (
          <div className="tab-content">
            <div className="tab-header">
              <h2>Points Management</h2>
              <button
                onClick={() => setShowAddPoints(true)}
                className="create-btn"
              >
                Add Points to Student
              </button>
            </div>

            <div className="students-list">
              {students.map(student => (
                <div key={student._id} className="student-item">
                  <div className="student-info">
                    <h3>{student.name}</h3>
                    <p>{student.email}</p>
                    <div className="student-meta">
                      <span>Points: {student.points || 0}</span>
                    </div>
                  </div>
                  <div className="student-actions">
                    <button
                      onClick={() => {
                        setPointsForm({...pointsForm, studentId: student._id});
                        setShowAddPoints(true);
                      }}
                      className="points-btn"
                    >
                      Add Points
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'activities' && (
          <div className="tab-content">
            <div className="tab-header">
              <h2>Manage Activities</h2>
              <button
                onClick={() => setShowCreateActivity(true)}
                className="create-btn"
              >
                Create Activity
              </button>
            </div>

            <div className="activities-list">
              {activities.map(activity => (
                <div key={activity._id} className="activity-item">
                  <div className="activity-info">
                    <h3>{activity.name}</h3>
                    <p>{activity.description}</p>
                    <div className="activity-meta">
                      <span className="category">{activity.category}</span>
                      <span>Capacity: {activity.currentEnrollment}/{activity.maxCapacity}</span>
                      <span>Points: {activity.pointsPerAttendance}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'events' && (
          <div className="tab-content">
            <div className="tab-header">
              <h2>Manage Events</h2>
              <button
                onClick={() => setShowCreateEvent(true)}
                className="create-btn"
              >
                Create Event
              </button>
            </div>

            <div className="events-list">
              {events.map(event => (
                <div key={event._id} className="event-item">
                  <div className="event-info">
                    <h3>{event.title}</h3>
                    <p>{event.description}</p>
                    <div className="event-meta">
                      <span>Date: {new Date(event.date).toLocaleDateString()}</span>
                      <span>Time: {event.time}</span>
                      <span>Location: {event.location}</span>
                      <span>Points: {event.pointsPerEvent}</span>
                    </div>
                  </div>
                  <div className="event-actions">
                    <button className="qr-btn">Download QR</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="tab-content">
            <h2>Analytics Dashboard</h2>
            <div className="analytics-grid">
              <div className="analytics-card">
                <h3>Total Activities</h3>
                <div className="metric">{activities.length}</div>
              </div>
              <div className="analytics-card">
                <h3>Total Events</h3>
                <div className="metric">{events.length}</div>
              </div>
              <div className="analytics-card">
                <h3>Total Enrollments</h3>
                <div className="metric">
                  {activities.reduce((sum, activity) => sum + activity.currentEnrollment, 0)}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Create Activity Modal */}
      {showCreateActivity && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Create New Activity</h2>
            <form onSubmit={handleCreateActivity}>
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  value={activityForm.name}
                  onChange={(e) => setActivityForm({...activityForm, name: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={activityForm.description}
                  onChange={(e) => setActivityForm({...activityForm, description: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Category</label>
                <select
                  value={activityForm.category}
                  onChange={(e) => setActivityForm({...activityForm, category: e.target.value})}
                >
                  <option value="sports">Sports</option>
                  <option value="club">Club</option>
                  <option value="cultural">Cultural</option>
                  <option value="academic">Academic</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Max Capacity</label>
                  <input
                    type="number"
                    value={activityForm.maxCapacity}
                    onChange={(e) => setActivityForm({...activityForm, maxCapacity: parseInt(e.target.value)})}
                    min="1"
                  />
                </div>
                <div className="form-group">
                  <label>Points per Attendance</label>
                  <input
                    type="number"
                    value={activityForm.pointsPerAttendance}
                    onChange={(e) => setActivityForm({...activityForm, pointsPerAttendance: parseInt(e.target.value)})}
                    min="0"
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setShowCreateActivity(false)}>Cancel</button>
                <button type="submit">Create Activity</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Event Modal */}
      {showCreateEvent && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Create New Event</h2>
            <form onSubmit={handleCreateEvent}>
              <div className="form-group">
                <label>Activity</label>
                <select
                  value={eventForm.activityId}
                  onChange={(e) => setEventForm({...eventForm, activityId: e.target.value})}
                  required
                >
                  <option value="">Select Activity</option>
                  {activities.map(activity => (
                    <option key={activity._id} value={activity._id}>{activity.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Title</label>
                <input
                  type="text"
                  value={eventForm.title}
                  onChange={(e) => setEventForm({...eventForm, title: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={eventForm.description}
                  onChange={(e) => setEventForm({...eventForm, description: e.target.value})}
                  required
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Date</label>
                  <input
                    type="date"
                    value={eventForm.date}
                    onChange={(e) => setEventForm({...eventForm, date: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Time</label>
                  <input
                    type="time"
                    value={eventForm.time}
                    onChange={(e) => setEventForm({...eventForm, time: e.target.value})}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Location</label>
                <input
                  type="text"
                  value={eventForm.location}
                  onChange={(e) => setEventForm({...eventForm, location: e.target.value})}
                  required
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Capacity</label>
                  <input
                    type="number"
                    value={eventForm.capacity}
                    onChange={(e) => setEventForm({...eventForm, capacity: parseInt(e.target.value)})}
                    min="1"
                  />
                </div>
                <div className="form-group">
                  <label>Points per Event</label>
                  <input
                    type="number"
                    value={eventForm.pointsPerEvent}
                    onChange={(e) => setEventForm({...eventForm, pointsPerEvent: parseInt(e.target.value)})}
                    min="0"
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setShowCreateEvent(false)}>Cancel</button>
                <button type="submit">Create Event</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Points Modal */}
      {showAddPoints && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Add Points to Student</h2>
            <form onSubmit={handleAddPoints}>
              <div className="form-group">
                <label>Student</label>
                <select
                  value={pointsForm.studentId}
                  onChange={(e) => setPointsForm({...pointsForm, studentId: e.target.value})}
                  required
                >
                  <option value="">Select Student</option>
                  {students.map(student => (
                    <option key={student._id} value={student._id}>{student.name} ({student.email})</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Points</label>
                <input
                  type="number"
                  value={pointsForm.points}
                  onChange={(e) => setPointsForm({...pointsForm, points: parseInt(e.target.value)})}
                  min="1"
                  required
                />
              </div>
              <div className="form-group">
                <label>Reason</label>
                <textarea
                  value={pointsForm.reason}
                  onChange={(e) => setPointsForm({...pointsForm, reason: e.target.value})}
                  placeholder="Optional reason for adding points"
                />
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setShowAddPoints(false)}>Cancel</button>
                <button type="submit">Add Points</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
