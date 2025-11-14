import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './StudentDashboard.css';

const StudentDashboard = () => {
  const [user, setUser] = useState(null);
  const [activities, setActivities] = useState([]);
  const [enrolledActivities, setEnrolledActivities] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [notifications, setNotifications] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const navigate = useNavigate();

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
      const [activitiesRes, profileRes, eventsRes, notificationsRes] = await Promise.all([
        axios.get('/api/activities', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('/api/auth/profile', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('/api/events', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('/api/notifications', { headers: { Authorization: `Bearer ${token}` } })
      ]);

      setActivities(activitiesRes.data.activities);
      setEnrolledActivities(profileRes.data.user.enrolledActivities);
      setEvents(eventsRes.data.events);
      setNotifications(notificationsRes.data.notifications);

      // Calculate achievements
      const userAchievements = calculateAchievements(profileRes.data.user);
      setAchievements(userAchievements);

      // Get recommendations
      if (profileRes.data.user.enrolledActivities.length > 0) {
        const recRes = await axios.get(`/api/activities/recommendations/${profileRes.data.user._id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setRecommendations(recRes.data.recommendations);
      }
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

  const calculateAchievements = (user) => {
    const achievements = [];
    const enrolledCount = user.enrolledActivities?.length || 0;
    const totalPoints = user.points || 0;

    if (enrolledCount >= 1) achievements.push({ name: 'First Steps', icon: '🎯', description: 'Enrolled in your first activity' });
    if (enrolledCount >= 5) achievements.push({ name: 'Active Participant', icon: '⭐', description: 'Enrolled in 5+ activities' });
    if (enrolledCount >= 10) achievements.push({ name: 'Sports Enthusiast', icon: '🏆', description: 'Enrolled in 10+ activities' });
    if (totalPoints >= 100) achievements.push({ name: 'Point Collector', icon: '💎', description: 'Earned 100+ points' });
    if (totalPoints >= 500) achievements.push({ name: 'Elite Athlete', icon: '👑', description: 'Earned 500+ points' });

    return achievements;
  };

  const handleEnroll = async (activityId) => {
    const token = localStorage.getItem('token');
    try {
      await axios.post(`/api/activities/${activityId}/register`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData(token);
    } catch (error) {
      alert(error.response?.data?.message || 'Error enrolling in activity');
    }
  };

  const handleScanQR = (eventId) => {
    navigate(`/scan/${eventId}`);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="header-left">
            <h1>🏆 Elite Sports Hub</h1>
            <div className="user-welcome">
              <span className="welcome-text">Welcome back, <strong>{user?.name}</strong></span>
              <div className="user-stats">
                <span className="points-badge">⭐ {user?.points || 0} Points</span>
                <span className="activities-badge">🎯 {enrolledActivities.length} Activities</span>
              </div>
            </div>
          </div>
          <div className="header-right">
            <button onClick={handleLogout} className="logout-btn">
              <span>🚪</span> Logout
            </button>
          </div>
        </div>

        <nav className="dashboard-nav">
          <button
            className={`nav-tab ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            📊 Overview
          </button>
          <button
            className={`nav-tab ${activeTab === 'activities' ? 'active' : ''}`}
            onClick={() => setActiveTab('activities')}
          >
            ⚽ Activities
          </button>
          <button
            className={`nav-tab ${activeTab === 'events' ? 'active' : ''}`}
            onClick={() => setActiveTab('events')}
          >
            📅 Events
          </button>
          <button
            className={`nav-tab ${activeTab === 'achievements' ? 'active' : ''}`}
            onClick={() => setActiveTab('achievements')}
          >
            🏆 Achievements
          </button>
        </nav>
      </header>

      <main className="dashboard-content">
        {activeTab === 'overview' && (
          <div className="overview-section">
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon">🎯</div>
                <div className="stat-content">
                  <h3>{enrolledActivities.length}</h3>
                  <p>Enrolled Activities</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">⭐</div>
                <div className="stat-content">
                  <h3>{user?.points || 0}</h3>
                  <p>Total Points</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">📅</div>
                <div className="stat-content">
                  <h3>{events.length}</h3>
                  <p>Upcoming Events</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">🏆</div>
                <div className="stat-content">
                  <h3>{achievements.length}</h3>
                  <p>Achievements</p>
                </div>
              </div>
            </div>

            <div className="overview-grid">
              <div className="overview-card">
                <h3>🎯 My Activities</h3>
                {enrolledActivities.length === 0 ? (
                  <div className="empty-state">
                    <p>You haven't enrolled in any activities yet.</p>
                    <button onClick={() => setActiveTab('activities')} className="explore-btn">
                      Explore Activities →
                    </button>
                  </div>
                ) : (
                  <div className="activity-list">
                    {enrolledActivities.slice(0, 3).map(activity => (
                      <div key={activity._id} className="activity-item">
                        <div className="activity-icon">⚽</div>
                        <div className="activity-info">
                          <h4>{activity.name}</h4>
                          <p>{activity.category} • {activity.pointsPerAttendance} pts</p>
                        </div>
                      </div>
                    ))}
                    {enrolledActivities.length > 3 && (
                      <button onClick={() => setActiveTab('activities')} className="view-more-btn">
                        View All Activities →
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="overview-card">
                <h3>📅 Upcoming Events</h3>
                {events.length === 0 ? (
                  <p className="empty-state">No upcoming events</p>
                ) : (
                  <div className="event-list">
                    {events.slice(0, 3).map(event => (
                      <div key={event._id} className="event-item">
                        <div className="event-date">
                          <span className="date">{new Date(event.date).getDate()}</span>
                          <span className="month">{new Date(event.date).toLocaleDateString('en', { month: 'short' })}</span>
                        </div>
                        <div className="event-info">
                          <h4>{event.title}</h4>
                          <p>{event.activity?.name}</p>
                          <button onClick={() => handleScanQR(event._id)} className="scan-btn">
                            📱 Scan QR
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="overview-card">
                <h3>🏆 Recent Achievements</h3>
                {achievements.length === 0 ? (
                  <p className="empty-state">Complete activities to earn achievements!</p>
                ) : (
                  <div className="achievement-list">
                    {achievements.slice(0, 3).map((achievement, index) => (
                      <div key={index} className="achievement-item">
                        <span className="achievement-icon">{achievement.icon}</span>
                        <div className="achievement-info">
                          <h4>{achievement.name}</h4>
                          <p>{achievement.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'activities' && (
          <>
            <section className="dashboard-section">
              <div className="section-header">
                <h2>🎯 My Activities</h2>
                <span className="section-count">{enrolledActivities.length} enrolled</span>
              </div>
              {enrolledActivities.length === 0 ? (
                <div className="empty-state-card">
                  <div className="empty-icon">🎯</div>
                  <h3>No Activities Yet</h3>
                  <p>Start your sports journey by enrolling in activities below!</p>
                </div>
              ) : (
                <div className="activities-grid">
                  {enrolledActivities.map(activity => (
                    <div key={activity._id} className="activity-card enrolled">
                      <div className="card-header">
                        <span className="activity-icon">⚽</span>
                        <span className="enrolled-badge">Enrolled</span>
                      </div>
                      <h3>{activity.name}</h3>
                      <p>{activity.description}</p>
                      <div className="card-footer">
                        <span className="category">{activity.category}</span>
                        <span className="points-info">⭐ {activity.pointsPerAttendance} pts/attendance</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="dashboard-section">
              <div className="section-header">
                <h2>🏃 Available Activities</h2>
                <span className="section-count">
                  {activities.filter(activity =>
                    !enrolledActivities.some(enrolled => enrolled._id === activity._id)
                  ).length} available
                </span>
              </div>
              <div className="activities-grid">
                {activities.filter(activity =>
                  !enrolledActivities.some(enrolled => enrolled._id === activity._id)
                ).map(activity => (
                  <div key={activity._id} className="activity-card available">
                    <div className="card-header">
                      <span className="activity-icon">⚽</span>
                    </div>
                    <h3>{activity.name}</h3>
                    <p>{activity.description}</p>
                    <div className="card-footer">
                      <span className="category">{activity.category}</span>
                      <span className="points-info">⭐ {activity.pointsPerAttendance} pts/attendance</span>
                    </div>
                    <button
                      onClick={() => handleEnroll(activity._id)}
                      className="enroll-btn"
                    >
                      🎯 Enroll Now
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {recommendations.length > 0 && (
              <section className="dashboard-section">
                <div className="section-header">
                  <h2>💡 Recommended for You</h2>
                  <span className="section-count">Personalized picks</span>
                </div>
                <div className="activities-grid">
                  {recommendations.map(activity => (
                    <div key={activity._id} className="activity-card recommended">
                      <div className="card-header">
                        <span className="activity-icon">💡</span>
                        <span className="recommended-badge">Recommended</span>
                      </div>
                      <h3>{activity.name}</h3>
                      <p>{activity.description}</p>
                      <div className="card-footer">
                        <span className="category">{activity.category}</span>
                        <span className="points-info">⭐ {activity.pointsPerAttendance} pts/attendance</span>
                      </div>
                      <button
                        onClick={() => handleEnroll(activity._id)}
                        className="enroll-btn"
                      >
                        🎯 Enroll Now
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {activeTab === 'events' && (
          <section className="dashboard-section">
            <div className="section-header">
              <h2>📅 Upcoming Events</h2>
              <span className="section-count">{events.length} events</span>
            </div>
            {events.length === 0 ? (
              <div className="empty-state-card">
                <div className="empty-icon">📅</div>
                <h3>No Events Scheduled</h3>
                <p>Check back later for upcoming sports events!</p>
              </div>
            ) : (
              <div className="events-grid">
                {events.map(event => (
                  <div key={event._id} className="event-card">
                    <div className="event-date-badge">
                      <span className="date">{new Date(event.date).getDate()}</span>
                      <span className="month">{new Date(event.date).toLocaleDateString('en', { month: 'short' })}</span>
                    </div>
                    <div className="event-content">
                      <h3>{event.title}</h3>
                      <p className="event-activity">{event.activity?.name}</p>
                      <p className="event-description">{event.description}</p>
                      <div className="event-details">
                        <span>🕒 {new Date(event.date).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })}</span>
                        <span>📍 {event.location}</span>
                      </div>
                      <button
                        onClick={() => handleScanQR(event._id)}
                        className="scan-qr-btn"
                      >
                        📱 Scan QR Code
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'achievements' && (
          <section className="dashboard-section">
            <div className="section-header">
              <h2>🏆 My Achievements</h2>
              <span className="section-count">{achievements.length} unlocked</span>
            </div>
            {achievements.length === 0 ? (
              <div className="empty-state-card">
                <div className="empty-icon">🏆</div>
                <h3>No Achievements Yet</h3>
                <p>Start participating in activities to unlock achievements!</p>
              </div>
            ) : (
              <div className="achievements-grid">
                {achievements.map((achievement, index) => (
                  <div key={index} className="achievement-card">
                    <div className="achievement-icon-large">{achievement.icon}</div>
                    <h3>{achievement.name}</h3>
                    <p>{achievement.description}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};

export default StudentDashboard;
