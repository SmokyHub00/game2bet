import { API_BASE_URL } from '../config';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
    FaUserCircle,
    FaCamera,
    FaKey,
    FaUsers,
    FaCopy,
    FaCheck,
    FaHeadset,
    FaFileContract,
    FaShieldAlt,
    FaSignOutAlt,
    FaEye,
    FaEyeSlash,
    FaTimes,
    FaEnvelope,
    FaUserTag,
    FaCalendarAlt,
    FaGift,
    FaChevronDown,
    FaChevronUp,
    FaUpload,
    FaImage
} from 'react-icons/fa';
import { useBalance } from '../context/BalanceContext';

interface User {
    id: number;
    name: string;
    username?: string;
    email: string;
    avatar?: string;
    role: string;
    status?: string;
    balance: number;
    play_credits?: number;
    referral_code?: string | null;
    created_at?: string;
}

interface ReferralStats {
    referral_code: string;
    total_referrals: number;
    successful_referrals: number;
    total_rewards: number;
}

const AVATAR_PRESETS = [
    { label: '👑 King', value: '👑' },
    { label: '🥷 Ninja', value: '🥷' },
    { label: '🎲 Roller', value: '🎲' },
    { label: '💎 Diamond', value: '💎' },
    { label: '🦁 Lion', value: '🦁' },
    { label: '🚀 Rocket', value: '🚀' },
    { label: '🃏 Joker', value: '🃏' },
    { label: '🐉 Dragon', value: '🐉' },
    { label: '🐺 Wolf', value: '🐺' },
    { label: '🎯 Sniper', value: '🎯' },
    { label: '⚡ Bolt', value: '⚡' },
    { label: '🔥 Fire', value: '🔥' },
];

const Profile = () => {
    const navigate = useNavigate();
    const { setBalance } = useBalance();
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const [user, setUser] = useState<User | null>(null);
    const [referralStats, setReferralStats] = useState<ReferralStats>({
        referral_code: '',
        total_referrals: 0,
        successful_referrals: 0,
        total_rewards: 0,
    });
    const [statsLoading, setStatsLoading] = useState(false);

    // Collapsible change password state
    const [isPasswordOpen, setIsPasswordOpen] = useState(false);

    // Password change input states
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [passwordLoading, setPasswordLoading] = useState(false);
    const [passwordError, setPasswordError] = useState('');
    const [passwordSuccess, setPasswordSuccess] = useState('');

    // Avatar modal state
    const [showAvatarModal, setShowAvatarModal] = useState(false);
    const [selectedAvatar, setSelectedAvatar] = useState('');
    const [customAvatarUrl, setCustomAvatarUrl] = useState('');
    const [avatarSaving, setAvatarSaving] = useState(false);
    const [avatarUploadError, setAvatarUploadError] = useState('');

    // Copy states
    const [copiedLink, setCopiedLink] = useState(false);
    const [copiedCode, setCopiedCode] = useState(false);

    // Modals
    const [showTermsModal, setShowTermsModal] = useState(false);
    const [showPrivacyModal, setShowPrivacyModal] = useState(false);

    // Load initial user session
    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (!storedUser) {
            navigate('/login');
            return;
        }

        try {
            const parsedUser = JSON.parse(storedUser) as User;
            setUser(parsedUser);
            setSelectedAvatar(parsedUser.avatar || '');
            fetchProfileStats(parsedUser.id);
        } catch {
            localStorage.removeItem('user');
            navigate('/login');
        }
    }, [navigate]);

    const fetchProfileStats = async (userId: number) => {
        setStatsLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/user/profile-stats/?user_id=${userId}`);
            if (response.ok) {
                const data = await response.json();
                if (data.user) {
                    setUser((prev) => ({
                        ...prev,
                        ...data.user,
                    }));
                    const currentStored = JSON.parse(localStorage.getItem('user') || '{}');
                    localStorage.setItem('user', JSON.stringify({ ...currentStored, ...data.user }));
                }
                if (data.referral_stats) {
                    setReferralStats(data.referral_stats);
                }
            } else {
                fallbackReferralFetch();
            }
        } catch (err) {
            console.error('Failed to fetch profile stats:', err);
            fallbackReferralFetch();
        } finally {
            setStatsLoading(false);
        }
    };

    const fallbackReferralFetch = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/dashboard/referrals/`);
            if (response.ok) {
                const data = await response.json();
                const stored = localStorage.getItem('user');
                if (stored) {
                    const currentUser = JSON.parse(stored);
                    const userRefs = Array.isArray(data) ? data.filter((item) => item.referrer_email === currentUser.email) : [];
                    const rewards = userRefs.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
                    setReferralStats({
                        referral_code: currentUser.referral_code || 'NO-CODE',
                        total_referrals: userRefs.length,
                        successful_referrals: userRefs.filter((r) => r.status === 'active').length,
                        total_rewards: rewards,
                    });
                }
            }
        } catch (err) {
            console.error('Fallback referral error:', err);
        }
    };

    const referralLink = useMemo(() => {
        const code = user?.referral_code || referralStats.referral_code || '';
        const origin = window.location.origin;
        return code ? `${origin}/login?ref=${code}` : '';
    }, [user?.referral_code, referralStats.referral_code]);

    const handleCopyReferralLink = async () => {
        if (!referralLink) return;
        try {
            await navigator.clipboard.writeText(referralLink);
            setCopiedLink(true);
            setTimeout(() => setCopiedLink(false), 2000);
        } catch (err) {
            console.error('Copy link failed:', err);
        }
    };

    const handleCopyReferralCode = async () => {
        const code = user?.referral_code || referralStats.referral_code;
        if (!code) return;
        try {
            await navigator.clipboard.writeText(code);
            setCopiedCode(true);
            setTimeout(() => setCopiedCode(false), 2000);
        } catch (err) {
            console.error('Copy code failed:', err);
        }
    };

    const handlePasswordChange = async (e: React.FormEvent) => {
        e.preventDefault();
        setPasswordError('');
        setPasswordSuccess('');

        if (!currentPassword) {
            setPasswordError('Please enter your current password.');
            return;
        }

        if (newPassword.length < 6) {
            setPasswordError('New password must be at least 6 characters.');
            return;
        }

        if (newPassword !== confirmPassword) {
            setPasswordError('New passwords do not match.');
            return;
        }

        if (!user?.id) {
            setPasswordError('User session expired. Please log in again.');
            return;
        }

        setPasswordLoading(true);

        try {
            const response = await fetch(`${API_BASE_URL}/api/user/change-password/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    user_id: user.id,
                    current_password: currentPassword,
                    new_password: newPassword,
                    confirm_new_password: confirmPassword,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                const msg = data.detail || (data.errors ? Object.values(data.errors).flat().join(', ') : 'Failed to change password.');
                setPasswordError(msg);
                return;
            }

            setPasswordSuccess('Password updated successfully!');
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } catch (err) {
            console.error('Password change error:', err);
            setPasswordError('Connection error. Please try again later.');
        } finally {
            setPasswordLoading(false);
        }
    };

    const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        setAvatarUploadError('');
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            setAvatarUploadError('Please select an image smaller than 5MB.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_SIZE = 256;
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > MAX_SIZE) {
                        height *= MAX_SIZE / width;
                        width = MAX_SIZE;
                    }
                } else {
                    if (height > MAX_SIZE) {
                        width *= MAX_SIZE / height;
                        height = MAX_SIZE;
                    }
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.drawImage(img, 0, 0, width, height);
                    const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
                    setSelectedAvatar(compressedDataUrl);
                    setCustomAvatarUrl('');
                }
            };
            img.src = event.target?.result as string;
        };
        reader.readAsDataURL(file);
    };

    const handleSaveAvatar = async (avatarValue: string) => {
        if (!user?.id) return;
        setAvatarSaving(true);
        setAvatarUploadError('');

        try {
            const response = await fetch(`${API_BASE_URL}/api/user/update-profile/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    user_id: user.id,
                    avatar: avatarValue,
                }),
            });

            if (response.ok) {
                const data = await response.json();
                const updatedUser = { ...user, avatar: avatarValue };
                setUser(updatedUser);
                localStorage.setItem('user', JSON.stringify({ ...data.user, avatar: avatarValue }));
                setShowAvatarModal(false);
            } else {
                const updatedUser = { ...user, avatar: avatarValue };
                setUser(updatedUser);
                localStorage.setItem('user', JSON.stringify(updatedUser));
                setShowAvatarModal(false);
            }
        } catch (err) {
            console.error('Failed to update avatar:', err);
            const updatedUser = { ...user, avatar: avatarValue };
            setUser(updatedUser);
            localStorage.setItem('user', JSON.stringify(updatedUser));
            setShowAvatarModal(false);
        } finally {
            setAvatarSaving(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('user');
        localStorage.removeItem('isAuthenticated');
        localStorage.removeItem('playCredits');
        localStorage.removeItem('adminUser');
        setBalance(0);
        navigate('/login');
    };

    if (!user) {
        return (
            <div className="page-content d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
                <div className="spinner-border text-primary-green" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
            </div>
        );
    }

    const isImageAvatar = (val?: string) => {
        if (!val) return false;
        return val.startsWith('http') || val.startsWith('data:image');
    };

    return (
        <div className="page-content fade-in pb-5">
            {/* Header Title */}
            <div className="d-flex align-items-center justify-content-between mb-4">
                <h4 className="page-title mb-0 fw-bold text-light">My Profile</h4>
                <span className="badge bg-dark border border-secondary text-primary-green px-3 py-2 rounded-pill fw-semibold">
                    {user.role === 'admin' ? '🛡️ Admin' : '⭐ VIP Member'}
                </span>
            </div>

            {/* Profile Header Card */}
            <div className="card-box mb-4 position-relative overflow-hidden text-center p-4">
                {/* Background Ambient Glow */}
                <div
                    className="position-absolute rounded-circle"
                    style={{
                        width: '180px',
                        height: '180px',
                        background: 'var(--primary-green)',
                        filter: 'blur(90px)',
                        top: '-50px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        opacity: 0.15,
                        pointerEvents: 'none',
                    }}
                ></div>

                {/* Avatar Section */}
                <div className="position-relative d-inline-block mb-3">
                    <div
                        className="rounded-circle d-flex align-items-center justify-content-center mx-auto shadow-lg overflow-hidden"
                        style={{
                            width: '104px',
                            height: '104px',
                            background: '#1a1a1a',
                            border: '3px solid var(--primary-green)',
                            boxShadow: '0 0 20px rgba(0, 255, 115, 0.25)',
                        }}
                    >
                        {isImageAvatar(user.avatar) ? (
                            <img
                                src={user.avatar}
                                alt="avatar"
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                        ) : user.avatar ? (
                            <span style={{ fontSize: '46px' }}>{user.avatar}</span>
                        ) : (
                            <FaUserCircle size={76} className="text-primary-green" />
                        )}
                    </div>

                    {/* Change Avatar Button */}
                    <button
                        type="button"
                        className="btn position-absolute bottom-0 end-0 rounded-circle shadow-lg hover-scale d-flex align-items-center justify-content-center p-0"
                        style={{
                            width: '38px',
                            height: '38px',
                            backgroundColor: 'var(--primary-green)',
                            color: '#000000',
                            border: '3px solid #0c0c0c',
                            boxShadow: '0 4px 14px rgba(0, 255, 115, 0.5), 0 0 0 1px rgba(255,255,255,0.1)',
                            cursor: 'pointer',
                            zIndex: 2,
                        }}
                        onClick={() => {
                            setSelectedAvatar(user.avatar || '');
                            setShowAvatarModal(true);
                        }}
                        title="Change Avatar"
                    >
                        <FaCamera size={16} style={{ color: '#000000' }} />
                    </button>
                </div>

                {/* User Info */}
                <h4 className="fw-bold text-light mb-1">{user.name || 'Player'}</h4>
                <p className="text-secondary small mb-2 d-flex align-items-center justify-content-center gap-1">
                    <FaEnvelope size={12} className="text-primary-green" /> {user.email}
                </p>

                {/* Metadata Pills */}
                <div className="d-flex flex-wrap justify-content-center gap-2 mt-3">
                    <div className="bg-black border border-secondary px-3 py-1 rounded-pill small text-dim d-flex align-items-center gap-1">
                        <FaUserTag size={12} className="text-primary-green" />
                        <span>@{user.username || user.name.toLowerCase().replace(/\s+/g, '')}</span>
                    </div>

                    {user.created_at && (
                        <div className="bg-black border border-secondary px-3 py-1 rounded-pill small text-dim d-flex align-items-center gap-1">
                            <FaCalendarAlt size={12} className="text-primary-green" />
                            <span>Joined {new Date(user.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Account Section */}
            <div className="mb-4">
                <h5 className="text-light fw-bold mb-3 d-flex align-items-center gap-2">
                    <span className="text-primary-green">⚙️</span> Account Management
                </h5>

                {/* 1. Change Password - Collapsible Dropdown Accordion */}
                <div className="card-box mb-3 p-0 overflow-hidden" style={{ transition: 'all 0.3s ease' }}>
                    <div
                        className="p-3 d-flex align-items-center justify-content-between hover-scale"
                        style={{ cursor: 'pointer', backgroundColor: isPasswordOpen ? '#1b1b1b' : 'transparent' }}
                        onClick={() => {
                            setIsPasswordOpen(!isPasswordOpen);
                            setPasswordError('');
                            setPasswordSuccess('');
                        }}
                    >
                        <div className="d-flex align-items-center gap-3">
                            <div className="p-2 rounded bg-dark border border-secondary text-primary-green d-flex align-items-center justify-content-center">
                                <FaKey size={16} />
                            </div>
                            <div>
                                <h6 className="text-light fw-bold mb-0">Change Password</h6>
                                <small className="text-secondary">
                                    {isPasswordOpen ? 'Enter passwords below' : 'Click to update your password'}
                                </small>
                            </div>
                        </div>
                        <div className="text-primary-green me-2">
                            {isPasswordOpen ? <FaChevronUp size={14} /> : <FaChevronDown size={14} />}
                        </div>
                    </div>

                    {/* Expandable Dropdown Content */}
                    {isPasswordOpen && (
                        <div className="p-4 pt-2 border-top border-dark fade-in">
                            {passwordError && (
                                <div className="alert alert-danger small py-2 mb-3 d-flex align-items-center justify-content-between">
                                    <span>{passwordError}</span>
                                    <button type="button" className="btn-close btn-close-white btn-sm" onClick={() => setPasswordError('')}></button>
                                </div>
                            )}

                            {passwordSuccess && (
                                <div className="alert alert-success small py-2 mb-3 d-flex align-items-center justify-content-between">
                                    <span>{passwordSuccess}</span>
                                    <button type="button" className="btn-close btn-close-white btn-sm" onClick={() => setPasswordSuccess('')}></button>
                                </div>
                            )}

                            <form onSubmit={handlePasswordChange}>
                                {/* Current Password */}
                                <div className="mb-3">
                                    <label className="text-secondary small fw-bold mb-1">Current Password</label>
                                    <div style={{ position: 'relative' }}>
                                        <input
                                            type={showCurrentPassword ? 'text' : 'password'}
                                            className="form-control bg-dark text-light border-secondary"
                                            style={{ borderRadius: '10px', fontSize: '14px', paddingRight: '42px' }}
                                            placeholder="Enter current password"
                                            value={currentPassword}
                                            onChange={(e) => setCurrentPassword(e.target.value)}
                                            required
                                        />
                                        <span
                                            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                            style={{
                                                position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                                                cursor: 'pointer', color: '#9aa0a6', fontSize: '14px', lineHeight: 1,
                                                background: 'none', border: 'none', padding: '4px'
                                            }}
                                        >
                                            {showCurrentPassword ? <FaEyeSlash /> : <FaEye />}
                                        </span>
                                    </div>
                                </div>

                                {/* New Password */}
                                <div className="mb-3">
                                    <label className="text-secondary small fw-bold mb-1">New Password</label>
                                    <div style={{ position: 'relative' }}>
                                        <input
                                            type={showNewPassword ? 'text' : 'password'}
                                            className="form-control bg-dark text-light border-secondary"
                                            style={{ borderRadius: '10px', fontSize: '14px', paddingRight: '42px' }}
                                            placeholder="Min 6 characters"
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            required
                                        />
                                        <span
                                            onClick={() => setShowNewPassword(!showNewPassword)}
                                            style={{
                                                position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                                                cursor: 'pointer', color: '#9aa0a6', fontSize: '14px', lineHeight: 1,
                                                background: 'none', border: 'none', padding: '4px'
                                            }}
                                        >
                                            {showNewPassword ? <FaEyeSlash /> : <FaEye />}
                                        </span>
                                    </div>
                                </div>

                                {/* Confirm New Password */}
                                <div className="mb-3">
                                    <label className="text-secondary small fw-bold mb-1">Confirm New Password</label>
                                    <div style={{ position: 'relative' }}>
                                        <input
                                            type={showConfirmPassword ? 'text' : 'password'}
                                            className="form-control bg-dark text-light border-secondary"
                                            style={{ borderRadius: '10px', fontSize: '14px', paddingRight: '42px' }}
                                            placeholder="Re-enter new password"
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            required
                                        />
                                        <span
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            style={{
                                                position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                                                cursor: 'pointer', color: '#9aa0a6', fontSize: '14px', lineHeight: 1,
                                                background: 'none', border: 'none', padding: '4px'
                                            }}
                                        >
                                            {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                                        </span>
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    className="btn btn-secondary w-100 py-2 fw-semibold d-flex align-items-center justify-content-center gap-2"
                                    style={{ borderRadius: '10px', fontSize: '14px' }}
                                    disabled={passwordLoading}
                                >
                                    {passwordLoading ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm" role="status"></span>
                                            <span>Updating Password...</span>
                                        </>
                                    ) : (
                                        <>
                                            <FaKey size={14} />
                                            <span>Update Password</span>
                                        </>
                                    )}
                                </button>
                            </form>
                        </div>
                    )}
                </div>

                {/* 2. Referrals & Rewards */}
                <div className="card-box p-4">
                    <div className="d-flex align-items-center justify-content-between mb-3">
                        <div className="d-flex align-items-center gap-2">
                            <div className="p-2 rounded bg-dark border border-secondary text-primary-green d-flex align-items-center justify-content-center">
                                <FaUsers size={16} />
                            </div>
                            <div>
                                <h6 className="text-light fw-bold mb-0">Referral Program</h6>
                                <small className="text-secondary">Earn bonus points for every friend you invite</small>
                            </div>
                        </div>
                        <button
                            className="btn btn-sm btn-outline-secondary text-light hover-scale"
                            style={{ fontSize: '12px', borderRadius: '8px' }}
                            onClick={() => navigate('/referrals')}
                        >
                            View All
                        </button>
                    </div>

                    {/* Referral Link Box */}
                    <div className="bg-black p-3 rounded-3 border border-secondary mb-3">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                            <label className="text-secondary small fw-bold">Your Referral Code</label>
                            <button
                                type="button"
                                className="btn btn-link text-primary-green p-0 small fw-bold text-decoration-none hover-scale"
                                onClick={handleCopyReferralCode}
                            >
                                {copiedCode ? <><FaCheck size={12} /> Copied</> : <><FaCopy size={12} /> Copy Code</>}
                            </button>
                        </div>
                        <div className="fs-5 fw-bold text-primary-green tracking-wider mb-3">
                            {user.referral_code || referralStats.referral_code || 'N/A'}
                        </div>

                        <label className="text-secondary small fw-bold mb-1">Shareable Referral Link</label>
                        <div className="d-flex align-items-center gap-2">
                            <input
                                type="text"
                                readOnly
                                value={referralLink}
                                className="form-control form-control-sm bg-dark text-light border-secondary"
                                style={{ fontSize: '12px', borderRadius: '8px' }}
                            />
                            <button
                                type="button"
                                className="btn btn-sm btn-primary-green px-3 fw-bold d-flex align-items-center gap-1 hover-scale flex-shrink-0"
                                style={{ borderRadius: '8px', minWidth: '95px' }}
                                onClick={handleCopyReferralLink}
                            >
                                {copiedLink ? (
                                    <>
                                        <FaCheck size={12} />
                                        <span>Copied!</span>
                                    </>
                                ) : (
                                    <>
                                        <FaCopy size={12} />
                                        <span>Copy Link</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Referral Statistics Grid */}
                    <div className="row g-2">
                        <div className="col-4">
                            <div className="bg-dark p-2 rounded-3 border border-secondary text-center">
                                <div className="text-secondary" style={{ fontSize: '11px' }}>Total</div>
                                <div className="text-light fw-bold fs-6">
                                    {statsLoading ? '...' : referralStats.total_referrals}
                                </div>
                            </div>
                        </div>
                        <div className="col-4">
                            <div className="bg-dark p-2 rounded-3 border border-secondary text-center">
                                <div className="text-secondary" style={{ fontSize: '11px' }}>Successful</div>
                                <div className="text-light fw-bold fs-6">
                                    {statsLoading ? '...' : referralStats.successful_referrals}
                                </div>
                            </div>
                        </div>
                        <div className="col-4">
                            <div className="bg-dark p-2 rounded-3 border border-secondary text-center">
                                <div className="text-secondary" style={{ fontSize: '11px' }}>Rewards</div>
                                <div className="text-primary-green fw-bold fs-6 d-flex align-items-center justify-content-center gap-1">
                                    <FaGift size={12} />
                                    <span>{statsLoading ? '...' : Number(referralStats.total_rewards || 0).toFixed(0)} pts</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Support & Legal Section */}
            <div className="mb-4">
                <h5 className="text-light fw-bold mb-3 d-flex align-items-center gap-2">
                    <span className="text-primary-green">⚖️</span> Support & Legal
                </h5>

                <div className="card-box p-2">
                    {/* Support Button */}
                    <button
                        type="button"
                        className="w-100 text-start p-3 border-0 bg-transparent text-light hover-scale d-flex align-items-center justify-content-between rounded-3"
                        style={{ cursor: 'pointer', transition: 'background 0.2s' }}
                        onClick={() => navigate('/chat')}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#1f1f1f')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                        <div className="d-flex align-items-center gap-3">
                            <div className="p-2 rounded bg-dark border border-secondary text-primary-green">
                                <FaHeadset size={18} />
                            </div>
                            <div>
                                <div className="text-light fw-bold small">Customer Support</div>
                                <div className="text-secondary" style={{ fontSize: '12px' }}>24/7 live assistance and ticket support</div>
                            </div>
                        </div>
                        <span className="text-secondary">›</span>
                    </button>

                    <div className="border-bottom border-dark my-1"></div>

                    {/* Terms & Conditions */}
                    <button
                        type="button"
                        className="w-100 text-start p-3 border-0 bg-transparent text-light hover-scale d-flex align-items-center justify-content-between rounded-3"
                        style={{ cursor: 'pointer', transition: 'background 0.2s' }}
                        onClick={() => setShowTermsModal(true)}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#1f1f1f')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                        <div className="d-flex align-items-center gap-3">
                            <div className="p-2 rounded bg-dark border border-secondary text-info">
                                <FaFileContract size={18} />
                            </div>
                            <div>
                                <div className="text-light fw-bold small">Terms & Conditions</div>
                                <div className="text-secondary" style={{ fontSize: '12px' }}>Platform rules, fair play, and usage agreement</div>
                            </div>
                        </div>
                        <span className="text-secondary">›</span>
                    </button>

                    <div className="border-bottom border-dark my-1"></div>

                    {/* Privacy Policy */}
                    <button
                        type="button"
                        className="w-100 text-start p-3 border-0 bg-transparent text-light hover-scale d-flex align-items-center justify-content-between rounded-3"
                        style={{ cursor: 'pointer', transition: 'background 0.2s' }}
                        onClick={() => setShowPrivacyModal(true)}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#1f1f1f')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                        <div className="d-flex align-items-center gap-3">
                            <div className="p-2 rounded bg-dark border border-secondary text-warning">
                                <FaShieldAlt size={18} />
                            </div>
                            <div>
                                <div className="text-light fw-bold small">Privacy Policy</div>
                                <div className="text-secondary" style={{ fontSize: '12px' }}>How your security and personal data are protected</div>
                            </div>
                        </div>
                        <span className="text-secondary">›</span>
                    </button>
                </div>
            </div>

            {/* Logout Section */}
            <div className="mt-4 pt-2">
                <button
                    type="button"
                    className="btn btn-outline-danger w-100 py-3 fw-bold hover-scale d-flex align-items-center justify-content-center gap-2 shadow"
                    style={{
                        borderRadius: '14px',
                        fontSize: '16px',
                        borderWidth: '1.5px',
                        backgroundColor: 'rgba(220, 53, 69, 0.08)',
                    }}
                    onClick={handleLogout}
                >
                    <FaSignOutAlt size={18} />
                    <span>Log Out of Account</span>
                </button>
            </div>

            {/* Avatar Selector Modal - True Screen Centered using React Portal */}
            {showAvatarModal && createPortal(
                <div
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        width: '100vw',
                        height: '100vh',
                        backgroundColor: 'rgba(0, 0, 0, 0.84)',
                        backdropFilter: 'blur(6px)',
                        zIndex: 99999,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '16px',
                    }}
                    onClick={() => setShowAvatarModal(false)}
                >
                    <div
                        className="card-box bg-dark border border-secondary p-4 w-100 fade-in"
                        style={{
                            maxWidth: '460px',
                            maxHeight: '90vh',
                            overflowY: 'auto',
                            borderRadius: '16px',
                            boxShadow: '0 12px 48px rgba(0, 0, 0, 0.9), 0 0 1px 1px #444',
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h5 className="text-light fw-bold mb-0">Choose Your Avatar</h5>
                            <button
                                type="button"
                                className="btn btn-link text-secondary p-0"
                                onClick={() => setShowAvatarModal(false)}
                            >
                                <FaTimes size={18} />
                            </button>
                        </div>

                        {avatarUploadError && (
                            <div className="alert alert-danger small py-2 mb-3">
                                {avatarUploadError}
                            </div>
                        )}

                        {/* Live Avatar Preview */}
                        <div className="text-center mb-4">
                            <div
                                className="rounded-circle d-flex align-items-center justify-content-center mx-auto mb-2 overflow-hidden"
                                style={{
                                    width: '86px',
                                    height: '86px',
                                    background: '#151515',
                                    border: '3px solid var(--primary-green)',
                                    boxShadow: '0 0 15px rgba(0, 255, 115, 0.3)',
                                }}
                            >
                                {isImageAvatar(selectedAvatar) ? (
                                    <img
                                        src={selectedAvatar}
                                        alt="Preview"
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                ) : selectedAvatar ? (
                                    <span style={{ fontSize: '38px' }}>{selectedAvatar}</span>
                                ) : (
                                    <FaUserCircle size={60} className="text-primary-green" />
                                )}
                            </div>
                            <small className="text-secondary">Current Selection</small>
                        </div>

                        {/* Upload Photo Button */}
                        <div className="mb-4">
                            <input
                                type="file"
                                ref={fileInputRef}
                                accept="image/*"
                                style={{ display: 'none' }}
                                onChange={handleImageFileUpload}
                            />
                            <button
                                type="button"
                                className="btn btn-outline-secondary w-100 py-2 text-light hover-scale d-flex align-items-center justify-content-center gap-2"
                                style={{ borderRadius: '10px', borderColor: 'var(--primary-green)' }}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <FaUpload className="text-primary-green" />
                                <span className="fw-semibold">Upload Image from Device</span>
                            </button>
                            <div className="text-center mt-1">
                                <small className="text-secondary" style={{ fontSize: '11px' }}>Supports JPG, PNG, WebP (Max 5MB)</small>
                            </div>
                        </div>

                        {/* Preset Avatars Grid */}
                        <label className="text-secondary small fw-bold mb-2 d-block">Or Choose a Preset Badge</label>
                        <div className="row g-2 mb-3">
                            {AVATAR_PRESETS.map((preset) => (
                                <div key={preset.value} className="col-3">
                                    <button
                                        type="button"
                                        className={`btn w-100 p-2 rounded-3 border d-flex flex-column align-items-center justify-content-center hover-scale ${
                                            selectedAvatar === preset.value
                                                ? 'border-primary-green bg-black'
                                                : 'border-secondary bg-dark text-light'
                                        }`}
                                        onClick={() => {
                                            setSelectedAvatar(preset.value);
                                            setCustomAvatarUrl('');
                                        }}
                                    >
                                        <span style={{ fontSize: '26px' }}>{preset.value}</span>
                                    </button>
                                </div>
                            ))}
                        </div>

                        {/* Custom Image URL Option */}
                        <div className="mb-4">
                            <label className="text-secondary small fw-bold mb-1 d-flex align-items-center gap-1">
                                <FaImage size={12} className="text-primary-green" /> Or Paste Image URL
                            </label>
                            <input
                                type="url"
                                className="form-control form-control-sm bg-black text-light border-secondary"
                                placeholder="https://example.com/avatar.png"
                                value={customAvatarUrl}
                                onChange={(e) => {
                                    setCustomAvatarUrl(e.target.value);
                                    setSelectedAvatar(e.target.value);
                                }}
                            />
                        </div>

                        <div className="d-flex gap-2">
                            <button
                                type="button"
                                className="btn btn-secondary w-50 py-2 fw-semibold"
                                onClick={() => setShowAvatarModal(false)}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="btn btn-secondary w-50 py-2 fw-semibold"
                                disabled={avatarSaving || !selectedAvatar}
                                onClick={() => handleSaveAvatar(selectedAvatar)}
                            >
                                {avatarSaving ? 'Saving...' : 'Save Avatar'}
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Terms & Conditions Modal - True Screen Centered using React Portal */}
            {showTermsModal && createPortal(
                <div
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        width: '100vw',
                        height: '100vh',
                        backgroundColor: 'rgba(0, 0, 0, 0.84)',
                        backdropFilter: 'blur(6px)',
                        zIndex: 99999,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '16px',
                    }}
                    onClick={() => setShowTermsModal(false)}
                >
                    <div
                        className="card-box bg-dark border border-secondary p-4 w-100 fade-in"
                        style={{
                            maxWidth: '520px',
                            maxHeight: '85vh',
                            display: 'flex',
                            flexDirection: 'column',
                            borderRadius: '16px',
                            boxShadow: '0 12px 48px rgba(0, 0, 0, 0.9), 0 0 1px 1px #444',
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h5 className="text-light fw-bold mb-0 d-flex align-items-center gap-2">
                                <FaFileContract className="text-info" /> Terms & Conditions
                            </h5>
                            <button
                                type="button"
                                className="btn btn-link text-secondary p-0"
                                onClick={() => setShowTermsModal(false)}
                            >
                                <FaTimes size={18} />
                            </button>
                        </div>

                        <div className="overflow-auto text-secondary small pe-2 flex-grow-1" style={{ lineHeight: 1.6 }}>
                            <p className="fw-bold text-light">1. Acceptance of Terms</p>
                            <p>By accessing or using the BeTx platform, you agree to be bound by these terms. If you do not agree to all terms, you may not use our services.</p>

                            <p className="fw-bold text-light mt-3">2. Eligibility & Age Restriction</p>
                            <p>You must be at least 18 years of age or the legal age required by your jurisdiction. Accounts registered by underage persons will be terminated immediately.</p>

                            <p className="fw-bold text-light mt-3">3. Fair Play & Security</p>
                            <p>Users must not engage in fraudulent behavior, multi-accounting, exploit vulnerabilities, or utilize unauthorized automated betting bots. Violators will face immediate ban and balance forfeit.</p>

                            <p className="fw-bold text-light mt-3">4. Deposits, Withdrawals & Referrals</p>
                            <p>Referral rewards are credited upon verification of authentic referee activity. BeTx reserves the right to review suspicious referral activities.</p>
                        </div>

                        <div className="pt-3 border-top border-secondary mt-3 text-end">
                            <button
                                type="button"
                                className="btn btn-primary-green btn-sm px-4 fw-bold"
                                onClick={() => setShowTermsModal(false)}
                            >
                                Understood
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Privacy Policy Modal - True Screen Centered using React Portal */}
            {showPrivacyModal && createPortal(
                <div
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        width: '100vw',
                        height: '100vh',
                        backgroundColor: 'rgba(0, 0, 0, 0.84)',
                        backdropFilter: 'blur(6px)',
                        zIndex: 99999,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '16px',
                    }}
                    onClick={() => setShowPrivacyModal(false)}
                >
                    <div
                        className="card-box bg-dark border border-secondary p-4 w-100 fade-in"
                        style={{
                            maxWidth: '520px',
                            maxHeight: '85vh',
                            display: 'flex',
                            flexDirection: 'column',
                            borderRadius: '16px',
                            boxShadow: '0 12px 48px rgba(0, 0, 0, 0.9), 0 0 1px 1px #444',
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h5 className="text-light fw-bold mb-0 d-flex align-items-center gap-2">
                                <FaShieldAlt className="text-warning" /> Privacy Policy
                            </h5>
                            <button
                                type="button"
                                className="btn btn-link text-secondary p-0"
                                onClick={() => setShowPrivacyModal(false)}
                            >
                                <FaTimes size={18} />
                            </button>
                        </div>

                        <div className="overflow-auto text-secondary small pe-2 flex-grow-1" style={{ lineHeight: 1.6 }}>
                            <p className="fw-bold text-light">1. Information We Collect</p>
                            <p>We collect your username, email address, password hashes, transaction history, and gameplay activity to provide and safeguard gaming services.</p>

                            <p className="fw-bold text-light mt-3">2. How We Protect Your Data</p>
                            <p>All sensitive credentials and password hashes are encrypted using industry-standard hashing algorithms (PBKDF2 SHA256). We never sell your personal information to third parties.</p>

                            <p className="fw-bold text-light mt-3">3. Cookies & Session Storage</p>
                            <p>Local session tokens are stored securely to maintain your login status and sync your wallet balance across tabs and game sessions.</p>
                        </div>

                        <div className="pt-3 border-top border-secondary mt-3 text-end">
                            <button
                                type="button"
                                className="btn btn-primary-green btn-sm px-4 fw-bold"
                                onClick={() => setShowPrivacyModal(false)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

export default Profile;
