import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { FaGamepad, FaUsers, FaWallet, FaUserFriends, FaCommentDots, FaTachometerAlt, FaBars, FaTimes, FaSignOutAlt, FaShieldAlt } from 'react-icons/fa';

type DashboardSummary = {
  total_users: number;
  active_users: number;
  total_balance: number;
  total_revenue: number;
  total_referrals: number;
  recent_users: Array<{ id: number; name: string; email: string; balance: number; status: string; role: string; created_at: string }>;
  games: Array<{ id: number; name: string; category: string; status: string; players: number; revenue: number }>;
};

const adminMenu = [
  { label: 'Overview', icon: FaTachometerAlt, path: '' },
  { label: 'Games', icon: FaGamepad, path: 'games' },
  { label: 'Users', icon: FaUsers, path: 'users' },
  { label: 'Wallet', icon: FaWallet, path: 'wallet' },
  { label: 'Referrals', icon: FaUserFriends, path: 'referrals' },
  { label: 'Chat', icon: FaCommentDots, path: 'chat' },
];

const currency = (value: number) => `$${Number(value || 0).toFixed(2)}`;

const DashboardOverview = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const response = await fetch('http://localhost:8000/api/dashboard/summary/');
        const data = await response.json();
        setSummary(data);
      } catch (error) {
        console.error('Failed to fetch dashboard summary', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, []);

  if (loading) {
    return <div className="admin-panel loading">Loading dashboard...</div>;
  }

  if (!summary) {
    return <div className="admin-panel error">Unable to load admin dashboard.</div>;
  }

  return (
    <div className="admin-panel">
      <div className="admin-header-row">
        <div>
          <p className="eyebrow">Overview</p>
          <h2>Admin dashboard</h2>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card accent">
          <span>Total Users</span>
          <strong>{summary.total_users}</strong>
          <small>{summary.active_users} active</small>
        </div>
        <div className="stat-card">
          <span>Total Balance</span>
          <strong>{currency(summary.total_balance)}</strong>
          <small>Across all wallets</small>
        </div>
        <div className="stat-card">
          <span>Total Revenue</span>
          <strong>{currency(summary.total_revenue)}</strong>
          <small>From all games</small>
        </div>
        <div className="stat-card">
          <span>Referrals</span>
          <strong>{summary.total_referrals}</strong>
          <small>Active invites</small>
        </div>
      </div>

      <div className="content-grid">
        <div className="panel-card">
          <div className="section-head">
            <h3>Recent users</h3>
          </div>
          <div className="table-list">
            {summary.recent_users.map((user) => (
              <div key={user.id} className="list-row">
                <div>
                  <h4>{user.name}</h4>
                  <p>{user.email}</p>
                </div>
                <div className="right-meta">
                  <span className={`status-badge ${user.status}`}>{user.status}</span>
                  <strong>{currency(user.balance)}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel-card">
          <div className="section-head">
            <h3>Top games</h3>
          </div>
          <div className="game-list">
            {summary.games.map((game) => (
              <div key={game.id} className="game-item">
                <div>
                  <h4>{game.name}</h4>
                  <p>{game.category}</p>
                </div>
                <div className="right-meta">
                  <span>{game.players} players</span>
                  <strong>{currency(game.revenue)}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const GamesAdmin = () => {
  const [games, setGames] = useState<any[]>([]);

  const fetchGames = async () => {
    const response = await fetch('http://localhost:8000/api/dashboard/games/?all=true');
    if (response.ok) {
      const data = await response.json();
      setGames(data);
    }
  };

  useEffect(() => {
    fetchGames();
  }, []);

  const handleStatusChange = async (gameId: number, nextStatus: string) => {
    try {
      const response = await fetch(`http://localhost:8000/api/dashboard/games/${gameId}/status/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!response.ok) {
        throw new Error('Failed to update game status');
      }

      const updatedGame = await response.json();
      setGames((prev) => prev.map((game) => game.id === gameId ? { ...game, status: updatedGame.status } : game));
    } catch (error) {
      console.error('Failed to update game status', error);
      alert('Unable to update game status.');
    }
  };

  return (
    <div className="admin-panel">
      <h2>Games management</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Category</th>
              <th>Status</th>
              <th>Players</th>
              <th>Revenue</th>
            </tr>
          </thead>
          <tbody>
            {games.map((game) => (
              <tr key={game.id}>
                <td>{game.name}</td>
                <td>{game.category}</td>
                <td>
                  <select
                    className="status-select"
                    value={game.status}
                    onChange={(event) => handleStatusChange(game.id, event.target.value)}
                  >
                    <option value="active">Active</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </td>
                <td>{game.players}</td>
                <td>{currency(game.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const UsersAdmin = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [showUserDetailsModal, setShowUserDetailsModal] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [userNotifications, setUserNotifications] = useState<any[]>([]);
  const [notificationTitle, setNotificationTitle] = useState('');
  const [notificationMessage, setNotificationMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchUsers = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/dashboard/users/');
      const data = await response.json();
      setUsers(data);
    } catch (err) {
      console.error('Failed to fetch users', err);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUserNotifications = async (userId: number) => {
    setLoadingNotifications(true);
    try {
      const response = await fetch(`http://localhost:8000/api/notifications/user/?user_id=${userId}`);
      const data = await response.json();
      setUserNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch notifications', err);
      setUserNotifications([]);
    } finally {
      setLoadingNotifications(false);
    }
  };

  const handleViewDetails = async (user: any) => {
    setSelectedUser(user);
    setShowUserDetailsModal(true);
    setError('');
    setSuccess('');
    await fetchUserNotifications(user.id);
  };

  const handleDeleteUser = async (userId: number) => {
    const confirmed = window.confirm('Are you sure you want to delete this user?');
    if (!confirmed) return;

    try {
      const response = await fetch(`http://localhost:8000/api/dashboard/users/${userId}/delete/`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Failed to delete user');
      }

      setUsers((prev) => prev.filter((user) => user.id !== userId));
      if (selectedUser && selectedUser.id === userId) {
        setShowUserDetailsModal(false);
        setSelectedUser(null);
      }
    } catch (err) {
      console.error('Delete user error:', err);
      alert(err instanceof Error ? err.message : 'Failed to delete user');
    }
  };

  const handleDeleteNotification = async (notificationId: number) => {
    const confirmed = window.confirm('Delete this notification?');
    if (!confirmed) return;

    try {
      const response = await fetch(`http://localhost:8000/api/notifications/${notificationId}/delete/`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Failed to delete notification');
      }

      setUserNotifications((prev) => prev.filter((item) => item.id !== notificationId));
    } catch (err) {
      console.error('Delete notification error:', err);
      alert(err instanceof Error ? err.message : 'Failed to delete notification');
    }
  };

  const handleSendNotification = async () => {
    if (!selectedUser || !notificationTitle || !notificationMessage) {
      setError('All fields are required');
      return;
    }

    setSending(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('http://localhost:8000/api/notifications/send/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: selectedUser.id,
          title: notificationTitle,
          message: notificationMessage,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.detail || errorData.errors?.message || 'Failed to send notification');
        return;
      }

      setSuccess('Notification sent successfully!');
      setNotificationTitle('');
      setNotificationMessage('');
      await fetchUserNotifications(selectedUser.id);
      setTimeout(() => {
        setShowNotificationModal(false);
        setSuccess('');
      }, 1200);
    } catch (err) {
      setError('Failed to send notification');
      console.error('Error:', err);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="admin-panel">
      <h2>Users</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Referral Code</th>
              <th>Phone Number</th>
              <th>Status</th>
              <th>Balance</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>{user.referral_code || '—'}</td>
                <td>{user.phone_number || 'Not Added'}</td>
                <td><span className={`status-badge ${user.status}`}>{user.status}</span></td>
                <td>{currency(user.balance)}</td>
                <td>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => handleViewDetails(user)}
                      style={{
                        padding: '6px 10px',
                        backgroundColor: '#00ff73',
                        color: '#000',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: 'bold'
                      }}
                    >
                      View Details
                    </button>
                    <button
                      onClick={() => handleDeleteUser(user.id)}
                      style={{
                        padding: '6px 10px',
                        backgroundColor: '#ff4d4d',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: 'bold'
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showUserDetailsModal && selectedUser && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#1a1a1a',
            padding: '24px',
            borderRadius: '12px',
            border: '1px solid #333',
            width: '90%',
            maxWidth: '520px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.5)',
            maxHeight: '80vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <h3 style={{ color: '#00ff73', margin: 0 }}>
                {selectedUser.name}
              </h3>
              <button
                onClick={() => {
                  setShowUserDetailsModal(false);
                  setSelectedUser(null);
                  setError('');
                  setSuccess('');
                }}
                style={{
                  background: 'transparent',
                  border: '1px solid #555',
                  color: '#fff',
                  borderRadius: '6px',
                  padding: '6px 10px',
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            </div>

            <div style={{ marginBottom: '20px', color: '#ddd' }}>
              <p style={{ margin: '6px 0' }}><strong>Email:</strong> {selectedUser.email}</p>
              <p style={{ margin: '6px 0' }}><strong>Referral Code:</strong> {selectedUser.referral_code || 'Not assigned'}</p>
              <p style={{ margin: '6px 0' }}><strong>Phone Number:</strong> {selectedUser.phone_number || 'Not Added'}</p>
              <p style={{ margin: '6px 0' }}><strong>Status:</strong> {selectedUser.status}</p>
              <p style={{ margin: '6px 0' }}><strong>Balance:</strong> {currency(selectedUser.balance)}</p>
            </div>

            {/* Conversion summary removed as per request */}

            <button
              onClick={() => {
                setShowNotificationModal(true);
                setError('');
                setSuccess('');
              }}
              style={{
                padding: '8px 12px',
                backgroundColor: '#00ff73',
                color: '#000',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 'bold',
                marginBottom: '18px'
              }}
            >
              Send Notification
            </button>

            <div>
              <h4 style={{ color: '#fff', marginBottom: '12px' }}>Notifications</h4>
              {loadingNotifications ? (
                <p style={{ color: '#aaa' }}>Loading notifications...</p>
              ) : userNotifications.length === 0 ? (
                <p style={{ color: '#aaa' }}>No notifications found.</p>
              ) : (
                userNotifications.map((notification) => (
                  <div key={notification.id} style={{
                    border: '1px solid #333',
                    background: '#242424',
                    padding: '12px',
                    borderRadius: '8px',
                    marginBottom: '10px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', alignItems: 'flex-start' }}>
                      <div>
                        <strong style={{ color: '#00ff73', display: 'block', marginBottom: '6px' }}>{notification.title}</strong>
                        <span style={{ color: '#ddd', display: 'block' }}>{notification.message}</span>
                      </div>
                      <button
                        onClick={() => handleDeleteNotification(notification.id)}
                        style={{
                          backgroundColor: '#ff4d4d',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '6px 8px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: 'bold'
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {showNotificationModal && selectedUser && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1100
        }}>
          <div style={{
            backgroundColor: '#1a1a1a',
            padding: '30px',
            borderRadius: '12px',
            border: '1px solid #333',
            width: '90%',
            maxWidth: '400px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.5)'
          }}>
            <h3 style={{ color: '#00ff73', marginBottom: '20px' }}>
              Send Notification to {selectedUser.name}
            </h3>

            {error && (
              <div style={{
                backgroundColor: '#ff4444',
                color: '#fff',
                padding: '10px',
                borderRadius: '6px',
                marginBottom: '15px',
                fontSize: '14px'
              }}>
                {error}
              </div>
            )}

            {success && (
              <div style={{
                backgroundColor: '#00ff73',
                color: '#000',
                padding: '10px',
                borderRadius: '6px',
                marginBottom: '15px',
                fontSize: '14px'
              }}>
                {success}
              </div>
            )}

            <div style={{ marginBottom: '15px' }}>
              <label style={{ color: '#ccc', display: 'block', marginBottom: '5px', fontSize: '14px' }}>
                Title
              </label>
              <input
                type="text"
                value={notificationTitle}
                onChange={(e) => setNotificationTitle(e.target.value)}
                placeholder="Notification title"
                style={{
                  width: '100%',
                  padding: '10px',
                  backgroundColor: '#242424',
                  color: '#fff',
                  border: '1px solid #333',
                  borderRadius: '6px',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ color: '#ccc', display: 'block', marginBottom: '5px', fontSize: '14px' }}>
                Message
              </label>
              <textarea
                value={notificationMessage}
                onChange={(e) => setNotificationMessage(e.target.value)}
                placeholder="Notification message"
                rows={4}
                style={{
                  width: '100%',
                  padding: '10px',
                  backgroundColor: '#242424',
                  color: '#fff',
                  border: '1px solid #333',
                  borderRadius: '6px',
                  boxSizing: 'border-box',
                  fontFamily: 'inherit'
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button
                onClick={() => {
                  setShowNotificationModal(false);
                  setNotificationTitle('');
                  setNotificationMessage('');
                  setError('');
                }}
                style={{
                  padding: '10px',
                  backgroundColor: '#333',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: 'bold'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSendNotification}
                disabled={sending}
                style={{
                  padding: '10px',
                  backgroundColor: sending ? '#999' : '#00ff73',
                  color: '#000',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: sending ? 'default' : 'pointer',
                  fontWeight: 'bold'
                }}
              >
                {sending ? 'Sending...' : 'Send'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const WalletAdmin = () => {
  const [wallets, setWallets] = useState<any[]>([]);
  useEffect(() => {
    fetch('http://localhost:8000/api/dashboard/wallets/')
      .then((res) => res.json())
      .then((data) => setWallets(data));
  }, []);

  return (
    <div className="admin-panel">
      <h2>Wallet transactions</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Cash Amount</th>
              <th>Conversion Points</th>
              <th>Type</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {wallets.map((item) => {
              const isConversion = item.transaction_type === 'conversion';
              const cashAmount = Number(item.amount || 0);
              const pointValue = isConversion ? cashAmount.toFixed(2) : '0.00';

              return (
                <tr key={item.id}>
                  <td>{item.user_email}</td>
                  <td>{currency(cashAmount)}</td>
                  <td>{isConversion ? `${pointValue} pts` : '—'}</td>
                  <td>
                    {isConversion ? 'Conversion (Cash → Credits)' : item.transaction_type}
                  </td>
                  <td><span className={`status-badge ${item.status}`}>{item.status}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const ReferralsAdmin = () => {
  const [referrals, setReferrals] = useState<any[]>([]);
  useEffect(() => {
    fetch('http://localhost:8000/api/dashboard/referrals/')
      .then((res) => res.json())
      .then((data) => setReferrals(data));
  }, []);

  return (
    <div className="admin-panel">
      <h2>Referrals</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Referrer</th>
              <th>Referrer Code</th>
              <th>Referred</th>
              <th>Referred Code</th>
              <th>Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {referrals.map((item) => (
              <tr key={item.id}>
                <td>{item.referrer_email}</td>
                <td>{item.referrer_code || '—'}</td>
                <td>{item.referred_email}</td>
                <td>{item.referred_code || '—'}</td>
                <td>{currency(item.amount)}</td>
                <td><span className={`status-badge ${item.status}`}>{item.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}; 

const ChatAdmin = () => {
  const [supportUsers, setSupportUsers] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const adminChatEndRef = useRef<HTMLDivElement | null>(null);

  const adminUser = useMemo(() => {
    const raw = localStorage.getItem('adminUser') || localStorage.getItem('user');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }, []);

  const loadSupportUsers = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/dashboard/chat/');
      const data = await res.json();
      const users = Array.isArray(data) ? data : [];
      setSupportUsers(users);
      if (users.length > 0 && !selectedUserId) {
        setSelectedUserId(users[0].id);
      }
    } catch (error) {
      console.error('Failed to load support users:', error);
    }
  };

  const loadMessages = async (userId?: number) => {
    const id = userId ?? selectedUserId;
    if (!id) return;
    try {
      const res = await fetch(`http://localhost:8000/api/dashboard/chat/${id}/messages/`);
      const data = await res.json();
      setMessages(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  useEffect(() => {
    loadSupportUsers();
  }, []);

  useEffect(() => {
    if (selectedUserId) {
      loadMessages(selectedUserId);
      const timer = setInterval(() => loadMessages(selectedUserId), 3000);
      return () => clearInterval(timer);
    }
  }, [selectedUserId]);

  useEffect(() => {
    adminChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!selectedUserId || !draft.trim()) return;
    setSending(true);

    try {
      const response = await fetch('http://localhost:8000/api/dashboard/chat/send/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender_id: adminUser?.id || undefined,
          user_id: selectedUserId,
          message: draft.trim(),
          role: 'admin',
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || 'Could not send reply.');
      }

      setDraft('');
      await loadMessages(selectedUserId);
      setTimeout(() => {
        adminChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    } catch (error: any) {
      console.error('Failed to send reply:', error);
      alert(error.message || 'Could not send reply.');
    } finally {
      setSending(false);
    }
  };

  const currentSelectedUser = supportUsers.find((u) => u.id === selectedUserId);

  return (
    <div className="admin-panel">
      <h2>Chat support</h2>
      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '20px', height: '620px' }}>
        {/* Support Tickets List */}
        <div style={{ backgroundColor: '#111b22', borderRadius: '14px', border: '1px solid #223440', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '16px', borderBottom: '1px solid #223440', backgroundColor: '#16242d' }}>
            <h6 className="mb-0 text-light fw-bold">Active Conversations ({supportUsers.length})</h6>
          </div>
          <div className="admin-chat-scroll" style={{ flex: 1, overflowY: 'auto' }}>
            {supportUsers.length > 0 ? (
              supportUsers.map((u) => (
                <button
                  key={u.id}
                  onClick={() => setSelectedUserId(u.id)}
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    border: 'none',
                    backgroundColor: selectedUserId === u.id ? 'rgba(20, 241, 149, 0.15)' : 'transparent',
                    borderLeft: selectedUserId === u.id ? '4px solid #14f195' : '4px solid transparent',
                    color: selectedUserId === u.id ? '#14f195' : '#edf6ff',
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderBottom: '1px solid rgba(255,255,255,0.06)',
                    transition: 'all 0.2s',
                  }}
                >
                  <div className="small fw-bold">{u.name}</div>
                  <div className="text-truncate" style={{ fontSize: '11px', color: '#8ea2b4', marginTop: '2px' }}>{u.email}</div>
                </button>
              ))
            ) : (
              <div style={{ padding: '24px', textAlign: 'center', color: '#8ea2b4', fontSize: '14px' }}>No support conversations yet</div>
            )}
          </div>
        </div>

        {/* Chat Messages and Reply Area */}
        <div style={{ display: 'flex', flexDirection: 'column', backgroundColor: '#111b22', borderRadius: '14px', border: '1px solid #223440', overflow: 'hidden' }}>
          {selectedUserId ? (
            <>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #223440', backgroundColor: '#16242d', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h6 className="mb-0 text-light fw-bold">{currentSelectedUser?.name || 'Customer'}</h6>
                  <small style={{ color: '#8ea2b4', fontSize: '12px' }}>{currentSelectedUser?.email}</small>
                </div>
                <span className="status-badge live">Live Chat</span>
              </div>

              <div className="admin-chat-scroll" style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {messages.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#8ea2b4', margin: 'auto', fontSize: '14px' }}>
                    No messages in this ticket yet.
                  </div>
                ) : (
                  messages.map((item) => (
                    <div key={item.id} className={`chat-bubble ${item.role === 'admin' ? 'admin' : 'user'}`}>
                      <small>{item.role === 'admin' ? 'Support (You)' : (item.sender_name || currentSelectedUser?.name || 'Customer')}</small>
                      <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.4 }}>{item.message}</p>
                    </div>
                  ))
                )}
                <div ref={adminChatEndRef} />
              </div>

              <div style={{ padding: '16px 20px', borderTop: '1px solid #223440', backgroundColor: '#16242d', display: 'flex', gap: '12px' }}>
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !sending && draft.trim()) {
                      handleSendMessage();
                    }
                  }}
                  placeholder="Type a reply to the customer..."
                  style={{
                    flex: 1,
                    backgroundColor: '#111b22',
                    color: '#edf6ff',
                    border: '1px solid #223440',
                    borderRadius: '10px',
                    padding: '12px 16px',
                    fontSize: '14px',
                    outline: 'none',
                  }}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={sending || !draft.trim()}
                  style={{
                    backgroundColor: sending || !draft.trim() ? '#223440' : '#14f195',
                    color: sending || !draft.trim() ? '#8ea2b4' : '#0a0f14',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '12px 20px',
                    fontWeight: 700,
                    cursor: sending || !draft.trim() ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  {sending ? 'Sending...' : 'Reply'}
                </button>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, color: '#8ea2b4' }}>
              Select a conversation from the left to start chatting
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const user = useMemo(() => {
    const raw = localStorage.getItem('adminUser');
    return raw ? JSON.parse(raw) : null;
  }, []);

  useEffect(() => {
    if (!user) {
      navigate('/admin-login');
    }
  }, [navigate, user]);

  const handleLogout = () => {
    localStorage.removeItem('adminUser');
    navigate('/admin-login');
  };

  if (!user) return null;

  return (
    <div className="admin-dashboard-shell">
      <aside className={`admin-sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="sidebar-top">
          <div className="brand-box">
            <FaShieldAlt />
            <div>
              <h3>BeTx</h3>
              <small>admin</small>
            </div>
          </div>
        </div>

        <nav className="admin-nav">
          {adminMenu.map(({ label, icon: Icon, path }) => (
            <NavLink
              key={path || 'overview'}
              to={path ? `/admin/${path}` : '/admin'}
              className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <button className="logout-button" onClick={handleLogout}>
          <FaSignOutAlt />
          Logout
        </button>
      </aside>

      <main className="admin-main">
        <header className="admin-mobile-topbar">
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <FaTimes /> : <FaBars />}
          </button>
          <div className="admin-user-box">
            <span>{user.name}</span>
            <small>{user.email}</small>
          </div>
        </header>

        <Routes>
          <Route path="" element={<DashboardOverview />} />
          <Route path="games" element={<GamesAdmin />} />
          <Route path="users" element={<UsersAdmin />} />
          <Route path="wallet" element={<WalletAdmin />} />
          <Route path="referrals" element={<ReferralsAdmin />} />
          <Route path="chat" element={<ChatAdmin />} />
        </Routes>
      </main>
    </div>
  );
};

export default AdminDashboard;
