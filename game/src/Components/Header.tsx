import { useState, useEffect } from 'react';
import { FaBell, FaUserCircle, FaDice, FaSignOutAlt } from 'react-icons/fa';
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
    email: string;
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
    }, []); // Only run on mount — avoids re-registering interval on every balance change

    const fetchNotifications = async (userId?: number) => {
        try {
            const currentUserId = userId ?? user?.id;
            if (!currentUserId) return;

            const response = await fetch(`http://localhost:8000/api/notifications/user/?user_id=${currentUserId}`);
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
                        className="icon-btn btn-transparent avatar-btn hover-scale" 
                        onClick={handleProfileClick}
                        title={user ? 'Logout' : 'Login'}
                    >
                        <FaUserCircle size={24} />
                    </button>

                    {/* Logout Dropdown Menu */}
                    {user && showProfileMenu && (
                        <>
                            <div
                                className="position-fixed top-0 start-0 w-100 h-100"
                                style={{ zIndex: 1040 }}
                                onClick={() => setShowProfileMenu(false)}
                            ></div>
                            <div className="profile-dropdown position-absolute fade-in" style={{ top: '60px', right: '0', background: '#242424', padding: '12px 0', borderRadius: '12px', border: '1px solid #333', zIndex: 1050, width: '200px', boxShadow: '0 4px 12px rgba(0,0,0,0.5)' }}>
                                <div className="px-3 py-3 border-bottom border-dark">
                                    <p className="mb-1 text-light small fw-bold">{user.name}</p>
                                    <p className="mb-0 text-secondary text-truncate" style={{ fontSize: '12px' }}>{user.email}</p>
                                </div>

                                <div className="px-3 py-3 border-bottom border-dark">
                                    <p className="mb-1 text-secondary small">Referral code</p>
                                    <p className="mb-0 text-primary-green fw-bold small">{user.referral_code || 'Not available'}</p>
                                </div>

                                <button
                                    className="w-100 text-start px-3 py-3 border-0 bg-transparent text-danger hover-scale d-flex align-items-center gap-2"
                                    style={{ cursor: 'pointer' }}
                                    onClick={handleLogout}
                                >
                                    <FaSignOutAlt size={16} />
                                    Logout
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {showNotifications && user && (
                <>
                    <div
                        className="position-fixed top-0 start-0 w-100 h-100"
                        style={{ zIndex: 1040 }}
                        onClick={() => setShowNotifications(false)}
                    ></div>
                    <div className="notifications-dropdown position-absolute" style={notificationPanelStyle}>
                        <div className="d-flex justify-content-between align-items-center mb-2">
                            <h6 className="mb-0 text-light fw-bold">Notifications</h6>
                            <span className="small text-secondary fw-bold hover-scale" style={{ cursor: 'pointer' }} onClick={() => setShowNotifications(false)}>✕</span>
                        </div>
                        <hr className="my-2 border-secondary" />
                        
                        {notifications.length > 0 ? (
                            (() => {
                                const visibleNotifications = showAllNotifications ? notifications : notifications.slice(0, 2);
                                return (
                                    <>
                                        {visibleNotifications.map((notif, index) => (
                                            <div key={notif.id || index} className="notification-item py-3 border-bottom border-dark">
                                                <small className="text-primary-green d-block fw-bold mb-1">{notif.title}</small>
                                                <span className="text-light small d-block">{notif.message}</span>
                                            </div>
                                        ))}

                                        {notifications.length > 2 && (
                                            <div className="pt-3 text-center">
                                                <button
                                                    type="button"
                                                    className="btn btn-link p-0 text-primary-green small fw-bold text-decoration-underline"
                                                    onClick={() => setShowAllNotifications(!showAllNotifications)}
                                                    style={{ textDecoration: 'underline' }}
                                                >
                                                    {showAllNotifications ? 'Show less' : 'View more'}
                                                </button>
                                            </div>
                                        )}
                                    </>
                                );
                            })()
                        ) : (
                            <div className="py-3 text-center">
                                <span className="text-secondary small">No notifications yet</span>
                            </div>
                        )}
                    </div>
                </>
            )}
        </header>
    );
};

export default Header;
