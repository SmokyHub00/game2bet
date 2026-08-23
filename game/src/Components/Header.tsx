import { API_BASE_URL } from '../config';
import { useState, useEffect } from 'react';
import { FaBell, FaUserCircle, FaDice, FaSignOutAlt, FaUser } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { useBalance } from '../context/BalanceContext';

interface Notification {
    id?: string;
    title: string;
    message: string;
}

interface User {
    id: number;
    name: string;
    username?: string;
    email: string;
    avatar?: string;
    role: string;
    balance: number;
    referral_code?: string | null;
}

const Header = () => {
    const navigate = useNavigate();
    const { balance } = useBalance();
    const [showNotifications, setShowNotifications] = useState(false);
    const [showAllNotifications, setShowAllNotifications] = useState(false);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [user, setUser] = useState<User | null>(null);
    const [userBalance, setUserBalance] = useState<number>(balance);
    const [points, setPoints] = useState<number>(0);

    const refreshUserSession = () => {
        const storedUser = localStorage.getItem('user');
        if (!storedUser) {
            setUser(null);
            setUserBalance(0);
            setPoints(0);
            return;
        }

        try {
            const userData = JSON.parse(storedUser) as User;
            const storedPoints = Number(localStorage.getItem('playCredits') || 0);
            setUser(userData);
            setUserBalance(Number(userData.balance || 0));
            setPoints(storedPoints);
        } catch (err) {
            console.error('Failed to parse user data:', err);
            localStorage.removeItem('user');
            setUser(null);
            setUserBalance(0);
            setPoints(0);
        }
    };

    useEffect(() => {
        refreshUserSession();

        const storedUser = localStorage.getItem('user');
        if (!storedUser) return;

        try {
            const userData = JSON.parse(storedUser) as User;
            fetchNotifications(userData.id);

            const pollInterval = setInterval(() => {
                refreshUserSession();
                fetchNotifications(userData.id);
            }, 3000);

            return () => clearInterval(pollInterval);
        } catch (err) {
            console.error('Failed to parse user data:', err);
            localStorage.removeItem('user');
        }
    }, []);

    const fetchNotifications = async (userId?: number) => {
        try {
            const currentUserId = userId ?? user?.id;
            if (!currentUserId) return;

            const response = await fetch(`${API_BASE_URL}/api/notifications/user/?user_id=${currentUserId}`);
            if (response.ok) {
                const notifs = await response.json();
                setNotifications(Array.isArray(notifs) ? notifs : []);
            }
        } catch (err) {
            console.error('Failed to fetch notifications:', err);
            setNotifications([
                { title: 'System', message: 'Welcome to BeTx! Enjoy your experience.' },
                { title: 'Bonus', message: 'Receive 10% bonus on your first deposit.' }
            ]);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('user');
        localStorage.removeItem('isAuthenticated');
        localStorage.removeItem('playCredits');
        localStorage.removeItem('adminUser');
        setUser(null);
        setShowProfileMenu(false);
        navigate('/login');
    };

    const handleProfileClick = () => {
        if (user) {
            setShowProfileMenu(!showProfileMenu);
        } else {
            navigate('/login');
        }
    };

    const notificationPanelStyle = showAllNotifications
        ? {
            top: '60px',
            right: '16px',
            background: '#242424',
            padding: '16px',
            borderRadius: '12px',
            border: '1px solid #333',
            zIndex: 1050,
            width: '280px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
            maxHeight: '320px',
            overflowY: 'auto' as const,
            overflowX: 'hidden' as const,
            scrollBehavior: 'smooth' as const,
        }
        : {
            top: '60px',
            right: '16px',
            background: '#242424',
            padding: '16px',
            borderRadius: '12px',
            border: '1px solid #333',
            zIndex: 1050,
            width: '280px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
            maxHeight: 'none' as const,
            overflowY: 'visible' as const,
            overflowX: 'hidden' as const,
        };

    return (
        <header className="app-header position-relative z-3">
            <div className="header-logo d-flex align-items-center hover-scale" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
                <div className="logo-icon me-2">
                    <FaDice size={24} className="text-primary-green" />
                </div>
                <h5 className="mb-0 fw-bold logo-text">
                    Be<span className="text-primary-green">Tx</span>
                </h5>
            </div>

            <div className="header-actions">
                <div
                    className="balance-pill hover-scale badge-glow"
                    onClick={() => navigate('/wallet')}
                    style={{ cursor: 'pointer' }}
                >
                    <span className="balance-coin">🪙</span>
                    <span className="balance-amount text-primary-green fw-bold">${userBalance.toFixed(2)} • {points.toFixed(2)} pts</span>
                </div>

                {user && (
                    <button
                        className="icon-btn btn-transparent position-relative hover-scale"
                        onClick={() => setShowNotifications(!showNotifications)}
                    >
                        <FaBell />
                        {notifications.length > 0 && (
                            <span className="position-absolute top-0 start-100 translate-middle p-1 bg-danger border border-light rounded-circle badge-pulse" style={{ width: '8px', height: '8px', marginTop: '4px' }}></span>
                        )}
                    </button>
                )}

                <div className="position-relative">
                    <button 
                        className="icon-btn btn-transparent avatar-btn hover-scale d-flex align-items-center justify-content-center" 
                        onClick={handleProfileClick}
                        title={user ? 'Profile' : 'Login'}
                    >
                        {user?.avatar && (user.avatar.startsWith('http') || user.avatar.startsWith('data:image')) ? (
                            <img 
                                src={user.avatar} 
                                alt="avatar" 
                                className="rounded-circle border border-success" 
                                style={{ width: '28px', height: '28px', objectFit: 'cover' }} 
                            />
                        ) : user?.avatar ? (
                            <span 
                                className="rounded-circle d-flex align-items-center justify-content-center bg-dark border border-success" 
                                style={{ width: '28px', height: '28px', fontSize: '15px' }}
                            >
                                {user.avatar}
                            </span>
                        ) : (
                            <FaUserCircle size={24} />
                        )}
                    </button>

                    {/* Profile Dropdown Menu with strictly 2 options */}
                    {user && showProfileMenu && (
                        <>
                            <div
                                className="position-fixed top-0 start-0 w-100 h-100"
                                style={{ zIndex: 1040 }}
                                onClick={() => setShowProfileMenu(false)}
                            ></div>
                            <div className="profile-dropdown position-absolute fade-in" style={{ top: '50px', right: '0', background: '#202020', padding: '8px 0', borderRadius: '12px', border: '1px solid #333', zIndex: 1050, width: '180px', boxShadow: '0 8px 24px rgba(0,0,0,0.7)' }}>
                                <button
                                    className="w-100 text-start px-3 py-2 border-0 bg-transparent text-light hover-scale d-flex align-items-center gap-2"
                                    style={{ cursor: 'pointer', transition: 'background 0.2s', fontSize: '14px' }}
                                    onClick={() => {
                                        setShowProfileMenu(false);
                                        navigate('/profile');
                                    }}
                                >
                                    <FaUser className="text-primary-green" size={14} />
                                    <span>My Profile</span>
                                </button>
                                <div className="border-bottom border-dark my-1"></div>
                                <button
                                    className="w-100 text-start px-3 py-2 border-0 bg-transparent text-danger hover-scale d-flex align-items-center gap-2"
                                    style={{ cursor: 'pointer', transition: 'background 0.2s', fontSize: '14px' }}
                                    onClick={handleLogout}
                                >
                                    <FaSignOutAlt size={14} />
                                    <span>Logout</span>
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Notification Dropdown */}
            {showNotifications && (
                <div className="notification-panel position-absolute" style={notificationPanelStyle}>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                        <h6 className="mb-0 fw-bold">Notifications</h6>
                        <span
                            className="badge bg-dark text-primary-green hover-scale"
                            style={{ cursor: 'pointer', fontSize: '10px' }}
                            onClick={() => setShowAllNotifications(!showAllNotifications)}
                        >
                            {showAllNotifications ? 'Collapse' : 'View All'}
                        </span>
                    </div>

                    <div className="notification-list">
                        {(showAllNotifications ? notifications : notifications.slice(0, 3)).map((notif, index) => (
                            <div key={index} className="notification-item p-2 mb-2 rounded bg-dark border border-secondary">
                                <div className="d-flex justify-content-between">
                                    <span className="text-primary-green small fw-bold">{notif.title}</span>
                                    <span className="text-muted" style={{ fontSize: '10px' }}>Now</span>
                                </div>
                                <p className="mb-0 text-light small" style={{ fontSize: '12px' }}>{notif.message}</p>
                            </div>
                        ))}
                        {notifications.length === 0 && (
                            <div className="text-center text-muted small py-2">No new notifications</div>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
};

export default Header;
