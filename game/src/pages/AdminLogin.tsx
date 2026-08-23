import { API_BASE_URL } from '../config';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaShieldAlt, FaUserLock } from 'react-icons/fa';

const AdminLogin = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: 'admin', password: 'admin' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (field: 'username' | 'password', value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/login/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Login failed');
      }

      // Store admin session so ProtectedRoute(adminOnly) lets the admin through
      localStorage.setItem('adminUser', JSON.stringify(data.user));
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('isAuthenticated', 'true');
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid admin login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-auth-page">
      <div className="admin-auth-card">
        <div className="admin-auth-header">
          <div className="admin-auth-icon">
            <FaShieldAlt />
          </div>
          <h2>BeTx Admin</h2>
          <p>Secure control panel</p>
        </div>

        <form onSubmit={handleSubmit} className="admin-auth-form">
          <label>
            <span>Admin ID</span>
            <div className="input-with-icon">
              <FaUserLock />
              <input
                type="text"
                value={form.username}
                onChange={(e) => handleChange('username', e.target.value)}
                placeholder="admin"
                required
              />
            </div>
          </label>

          <label>
            <span>Password</span>
            <div className="input-with-icon">
              <FaShieldAlt />
              <input
                type="password"
                value={form.password}
                onChange={(e) => handleChange('password', e.target.value)}
                placeholder="admin"
                required
              />
            </div>
          </label>

          {error && <div className="auth-error">{error}</div>}

          <button type="submit" disabled={loading} className="primary-button admin-login-btn">
            {loading ? 'Signing in...' : 'Login as admin'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;
