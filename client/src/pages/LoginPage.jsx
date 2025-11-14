import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './LoginPage.css';

const LoginPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const navigate = useNavigate();

  const sportsImages = [
    'https://images.unsplash.com/photo-1574623452334-1e0ac2b3ccb4?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1577223625816-7546f13df25d?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1552657244-5f6e1e6b152b?w=800&h=600&fit=crop'
  ];

  const sportsQuotes = [
    "Champions keep playing until they get it right. - Billie Jean King",
    "The only way to prove you are a good sport is to lose. - Ernie Banks",
    "Sports do not build character. They reveal it. - Heywood Broun",
    "Success is where preparation and opportunity meet. - Bobby Unser",
    "The harder the battle, the sweeter the victory. - Les Brown",
    "Excellence is not a skill, it's an attitude. - Ralph Marston"
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prevIndex) =>
        prevIndex === sportsImages.length - 1 ? 0 : prevIndex + 1
      );
    }, 4000);
    return () => clearInterval(interval);
  }, [sportsImages.length]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const response = await axios.post(endpoint, formData);

      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));

      // Redirect based on role
      switch (response.data.user.role) {
        case 'student':
          navigate('/student');
          break;
        case 'admin':
          navigate('/admin');
          break;
        case 'coordinator':
          navigate('/coordinator');
          break;
        default:
          navigate('/student');
      }
    } catch (error) {
      setError(error.response?.data?.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="background-slider">
        {sportsImages.map((image, index) => (
          <div
            key={index}
            className={`background-image ${index === currentImageIndex ? 'active' : ''}`}
            style={{ backgroundImage: `url(${image})` }}
          />
        ))}
        <div className="background-overlay" />
      </div>

      <div className="content-wrapper">
        <div className="hero-section">
          <div className="hero-content">
            <h1 className="hero-title">Extra Curricular Activities Management Platform</h1>
            <p className="hero-subtitle">Empowering Student Growth Through Activities</p>
            <div className="quote-container">
              <p className="inspiring-quote">{sportsQuotes[currentImageIndex]}</p>
            </div>
            <div className="stats-container">
              <div className="stat-item">
                <span className="stat-number">500+</span>
                <span className="stat-label">Activities</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">10K+</span>
                <span className="stat-label">Students</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">50+</span>
                <span className="stat-label">Sports</span>
              </div>
            </div>
          </div>
        </div>

        <div className="login-section">
          <div className="login-card">
            <div className="login-header">
              <h1>Welcome to Extra Curricular Activities Platform</h1>
              <p>{isLogin ? 'Sign in to your account' : 'Join our vibrant community'}</p>
            </div>

            <form onSubmit={handleSubmit} className="login-form">
              {!isLogin && (
                <div className="form-group">
                  <label htmlFor="name">Full Name</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="Enter your full name"
                  />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="Enter your email"
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  placeholder="Enter your password"
                  minLength="6"
                />
              </div>

              {!isLogin && (
                <div className="form-group">
                  <label htmlFor="role">Role</label>
                  <select
                    id="role"
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                  >
                    <option value="student">Student</option>
                    <option value="admin">Activity Coordinator</option>
                    <option value="coordinator">System Administrator</option>
                  </select>
                </div>
              )}

              {error && <div className="error-message">{error}</div>}

              <button
                type="submit"
                className="login-btn"
                disabled={loading}
              >
                {loading ? (
                  <div className="loading-spinner">
                    <div className="spinner"></div>
                    Processing...
                  </div>
                ) : (
                  isLogin ? 'Sign In' : 'Join Our Platform'
                )}
              </button>
            </form>

            <div className="login-footer">
              <p>
                {isLogin ? "New to our platform?" : "Already a member?"}
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => setIsLogin(!isLogin)}
                >
                  {isLogin ? 'Join Now' : 'Sign In'}
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
