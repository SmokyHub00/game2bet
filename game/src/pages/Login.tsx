import { API_BASE_URL } from '../config';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaDice, FaEye, FaEyeSlash } from 'react-icons/fa';
import { useBalance } from '../context/BalanceContext';

const Login = () => {
    const navigate = useNavigate();
    const { setBalance } = useBalance();
    const [isSign, setIsSign] = useState(false);
    const [email, setEmail] = useState('');
    const [username, setUsername] = useState('');
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [referralCode, setReferralCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showForgotModal, setShowForgotModal] = useState(false);
    const [forgotEmail, setForgotEmail] = useState('');
    const [forgotLoading, setForgotLoading] = useState(false);
    const [forgotError, setForgotError] = useState('');
    const [forgotSuccess, setForgotSuccess] = useState('');

    const handleForgotPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setForgotLoading(true);
        setForgotError('');
        setForgotSuccess('');

        try {
            const response = await fetch(`${API_BASE_URL}/api/user/forgot-password/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: forgotEmail })
            });
            const data = await response.json();
            
            if (response.ok) {
                setForgotSuccess(data.message);
                // We keep the modal open so the user can read their temporary password
            } else {
                setForgotError(data.detail || 'Failed to reset password.');
            }
        } catch (error) {
            setForgotError('Connection error. Please try again.');
        } finally {
            setForgotLoading(false);
        }
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess('');

        try {
            const response = await fetch(`${API_BASE_URL}/api/user/login/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username: email,
                    password: password,
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                setError(errorData.detail || 'Login failed');
                return;
            }

            const data = await response.json();
            
            // Validate that we have a valid user ID from backend
            if (!data.user || !data.user.id) {
                setError('Invalid response from server. No user ID returned.');
                return;
            }

            // Clear stale session data so each new user starts with fresh points
            localStorage.removeItem('playCredits');
            localStorage.removeItem('user');
            localStorage.removeItem('isAuthenticated');
            localStorage.removeItem('adminUser');

            const loginPlayCredits = Number(data.user?.play_credits || 0);

            // Store user data in localStorage
            localStorage.setItem('user', JSON.stringify(data.user));
            localStorage.setItem('isAuthenticated', 'true');
            localStorage.setItem('playCredits', String(loginPlayCredits));

            // Sync BalanceContext so Header/Wallet update immediately
            setBalance(Number(data.user?.balance || 0));

            // Navigate based on user role
            if (data.user.role === 'admin') {
                navigate('/admin');
            } else {
                navigate('/');
            }
        } catch (err) {
            setError('Connection error. Make sure backend is running.');
            console.error('Login error:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess('');

        try {
            const response = await fetch(`${API_BASE_URL}/api/user/register/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: email,
                    username: username,
                    name: name,
                    password: password,
                    referral_code: referralCode.trim(),
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                const errorMessage = errorData.errors ? 
                    Object.values(errorData.errors).flat().join(', ') : 
                    errorData.detail || 'Signup failed';
                setError(errorMessage);
                return;
            }

            const data = await response.json();
            
            // Validate that we have a valid user ID from backend
            if (!data.user || !data.user.id) {
                setError('Invalid response from server. No user ID returned.');
                return;
            }

            // Clear any stale points/session data before a new user starts fresh
            localStorage.removeItem('playCredits');
            localStorage.removeItem('user');
            localStorage.removeItem('isAuthenticated');
            localStorage.removeItem('adminUser');

            // Success - show message and reset form
            setSuccess('Account created successfully! Please login with your credentials.');
            setEmail('');
            setUsername('');
            setName('');
            setPassword('');
            setReferralCode('');
            
            // Switch to login mode after 2 seconds
            setTimeout(() => {
                setIsSign(false);
                setSuccess('');
            }, 2000);
        } catch (err) {
            setError('Connection error. Make sure backend is running.');
            console.error('Signup error:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-content d-flex flex-column justify-content-center align-items-center fade-in bg-black" style={{ minHeight: '100vh', width: '100vw', margin: 0, padding: 0 }}>
            <div className="card-box w-100 p-5 position-relative overflow-hidden shadow-lg d-flex flex-column justify-content-center align-items-center" style={{ minHeight: '100vh', maxWidth: 'none', border: '1px solid #222', borderRadius: 0 }}>

                {/* Decorative Glow */}
                <div className="position-absolute rounded-circle" style={{ width: '150px', height: '150px', background: 'var(--primary-green)', filter: 'blur(100px)', top: '-50px', left: '-50px', opacity: 0.3 }}></div>

                <div style={{ width: '100%', maxWidth: '500px' }}>
                    <div className="text-center mb-4 position-relative z-1">
                        <FaDice size={48} className="text-primary-green mb-3 hover-scale" />
                        <h2 className="text-light fw-bold mb-1 logo-text">Be<span className="text-primary-green">Tx</span></h2>
                        <p className="text-secondary small">{isSign ? "Start your winning journey" : "Welcome back to the table"}</p>
                    </div>

                    {error && <div className="alert alert-danger small mb-3 position-relative z-1">{error}</div>}
                    {success && <div className="alert alert-success small mb-3 position-relative z-1">{success}</div>}

                    <form onSubmit={isSign ? handleSignup : handleLogin}>
                        {isSign && (
                            <>
                                <div className="mb-3 position-relative z-1">
                                    <label className="text-secondary small mb-1 fw-bold">Full Name</label>
                                    <input 
                                        type="text" 
                                        className="form-control auth-input bg-dark text-light scale-focus border-secondary px-3 py-3" 
                                        style={{ borderRadius: '12px', fontSize: '16px' }} 
                                        placeholder="Enter your full name"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="mb-3 position-relative z-1">
                                    <label className="text-secondary small mb-1 fw-bold">Username</label>
                                    <input 
                                        type="text" 
                                        className="form-control auth-input bg-dark text-light scale-focus border-secondary px-3 py-3" 
                                        style={{ borderRadius: '12px', fontSize: '16px' }} 
                                        placeholder="Choose a username"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        required
                                    />
                                </div>
                            </>
                        )}

                        <div className="mb-3 position-relative z-1">
                            <label className="text-secondary small mb-1 fw-bold">Email Address</label>
                            <input 
                                type="email" 
                                className="form-control auth-input bg-dark text-light scale-focus border-secondary px-3 py-3" 
                                style={{ borderRadius: '12px', fontSize: '16px' }} 
                                placeholder="Enter your email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="mb-4 position-relative z-1">
                            <div className="d-flex justify-content-between align-items-center mb-1">
                                <label className="text-secondary small fw-bold mb-0">Password</label>
                                {!isSign && (
                                    <span 
                                        className="text-primary-green small fw-bold hover-scale" 
                                        style={{ cursor: 'pointer', fontSize: '12px' }}
                                        onClick={() => setShowForgotModal(true)}
                                    >
                                        Forgot Password?
                                    </span>
                                )}
                            </div>
                            <div style={{ position: 'relative' }}>
                                <input 
                                    type={showPassword ? 'text' : 'password'} 
                                    className="form-control auth-input bg-dark text-light scale-focus border-secondary px-3 py-3" 
                                    style={{ borderRadius: '12px', fontSize: '16px', paddingRight: '48px' }} 
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                                <span
                                    onClick={() => setShowPassword(!showPassword)}
                                    style={{ 
                                        position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)',
                                        cursor: 'pointer', color: '#9aa0a6', fontSize: '16px', lineHeight: 1,
                                        background: 'none', border: 'none', padding: '4px'
                                    }}
                                >
                                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                                </span>
                            </div>
                        </div>

                        {isSign && (
                            <div className="mb-4 position-relative z-1">
                                <label className="text-secondary small mb-1 fw-bold">Referral Code (Optional)</label>
                                <input 
                                    type="text" 
                                    className="form-control auth-input bg-dark text-light scale-focus border-secondary px-3 py-3" 
                                    style={{ borderRadius: '12px', fontSize: '16px' }} 
                                    placeholder="Enter referral code if you have one"
                                    value={referralCode}
                                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                                />
                            </div>
                        )}

                        <button 
                            type="submit"
                            className="btn btn-primary-green w-100 py-4 mb-4 fw-bold hover-scale position-relative z-1" 
                            style={{ borderRadius: '16px', boxShadow: '0 4px 15px rgba(0, 255, 115, 0.3)', fontSize: '18px' }}
                            disabled={loading}
                        >
                            {loading ? (isSign ? "Creating Account..." : "Logging in...") : (isSign ? "Create Account" : "Login Securely")}
                        </button>
                    </form>

                    <p className="text-center text-secondary small mb-0 position-relative z-1">
                        {isSign ? "Already a member?" : "Don't have an account?"}
                        <span
                            className="text-light ms-2 fw-bold hover-scale d-inline-block"
                            style={{ cursor: 'pointer', borderBottom: '1px solid var(--primary-green)' }}
                            onClick={() => {
                                setIsSign(!isSign);
                                setError('');
                                setSuccess('');
                            }}>
                            {isSign ? "Login here" : "Claim your bonus"}
                        </span>
                    </p>
                </div>
            </div>

            {/* Forgot Password Modal */}
            {showForgotModal && (
                <>
                    <div 
                        className="modal-backdrop fade show" 
                        style={{ backgroundColor: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(5px)', zIndex: 1040 }}
                        onClick={() => { setShowForgotModal(false); setForgotSuccess(''); setForgotError(''); }}
                    ></div>
                    <div className="modal fade show d-block" tabIndex={-1} style={{ zIndex: 1050 }}>
                        <div className="modal-dialog modal-dialog-centered">
                            <div className="modal-content bg-dark text-light border border-secondary shadow-lg rounded-4 overflow-hidden" style={{ animation: 'fadeUp 0.3s ease-out' }}>
                                <div className="modal-header border-0 pb-0 position-relative">
                                    <h5 className="modal-title w-100 text-center fw-bold mt-2">Reset Password</h5>
                                    <button 
                                        type="button" 
                                        className="btn-close btn-close-white position-absolute" 
                                        style={{ top: '15px', right: '15px', opacity: 0.8 }}
                                        onClick={() => { setShowForgotModal(false); setForgotSuccess(''); setForgotError(''); }}
                                        aria-label="Close"
                                    ></button>
                                </div>
                                <div className="modal-body px-4 pb-4 pt-3 text-center">
                                    {!forgotSuccess ? (
                                        <>
                                            <p className="text-secondary small mb-4">Enter your email address and we'll send you a temporary password.</p>
                                            
                                            {forgotError && <div className="alert alert-danger small py-2 mb-3">{forgotError}</div>}

                                            <form onSubmit={handleForgotPassword}>
                                                <div className="form-group mb-4 text-start">
                                                    <input 
                                                        type="email" 
                                                        className="form-control auth-input bg-black text-light border border-secondary py-3 px-3 scale-focus"
                                                        style={{ borderRadius: '12px' }}
                                                        placeholder="name@example.com"
                                                        value={forgotEmail}
                                                        onChange={(e) => setForgotEmail(e.target.value)}
                                                        required
                                                    />
                                                </div>
                                                
                                                <button 
                                                    type="submit"
                                                    className="btn btn-primary-green w-100 py-3 fw-bold rounded-pill hover-scale shadow"
                                                    disabled={forgotLoading || !forgotEmail.trim()}
                                                >
                                                    {forgotLoading ? 'Processing...' : 'Reset Password'}
                                                </button>
                                            </form>
                                        </>
                                    ) : (
                                        <div className="py-3">
                                            <div className="alert alert-success small mb-4 p-3" style={{ borderRadius: '12px', border: '1px solid #00ff73', backgroundColor: 'rgba(0, 255, 113, 0.1)' }}>
                                                {forgotSuccess}
                                            </div>
                                            <button 
                                                className="btn btn-secondary w-100 py-2 fw-semibold rounded-pill"
                                                onClick={() => { setShowForgotModal(false); setForgotSuccess(''); setForgotError(''); }}
                                            >
                                                Back to Login
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default Login;
