import { API_BASE_URL } from '../config';
import { useState } from 'react';
import { FaGamepad } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

const dummyGames = [
    { id: 1, name: "Card Game", category: "Cards", color: "#ff4d4f", route: "/card-game" },
    { id: 2, name: "Crash", category: "Casino", color: "#36cfc9", route: "/card-game" },
    { id: 3, name: "Mines", category: "Casino", color: "#b37feb", route: "/card-game" },
    { id: 4, name: "Dice", category: "Dice", color: "#fadb14", route: "/card-game" },
    { id: 5, name: "Limbo", category: "Casino", color: "#52c41a", route: "/card-game" },
    { id: 6, name: "Plinko", category: "Lucky", color: "#ff7a45", route: "/all-games" },
    { id: 7, name: "Slots", category: "Slots", color: "#1890ff", route: "/card-game" },
];

const Games = () => {
    const navigate = useNavigate();
    const [searchQuery, setSearchQuery] = useState('');
    
    // Bonus Modal State
    const [showBonusModal, setShowBonusModal] = useState(false);
    const [phoneNumber, setPhoneNumber] = useState('');
    const [isClaiming, setIsClaiming] = useState(false);

    const handleClaimBonus = async () => {
        const storedUser = localStorage.getItem('user');
        if (!storedUser) {
            alert('Please login first.');
            return;
        }
        
        try {
            const user = JSON.parse(storedUser);
            setIsClaiming(true);
            const response = await fetch(`${API_BASE_URL}/api/user/claim-phone-bonus/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_id: user.id, phone_number: phoneNumber })
            });
            const data = await response.json();
            
            if (response.ok) {
                user.phone_number = data.phone_number;
                user.balance = data.balance;
                localStorage.setItem('user', JSON.stringify(user));
                
                // Dispatch event to update balance in UI globally (assuming context or similar listens to storage, or a custom event)
                window.dispatchEvent(new Event('storage'));
                
                setShowBonusModal(false);
                alert("Bonus claimed successfully! $5 has been added to your balance.");
            } else {
                alert(data.detail || 'Failed to claim bonus.');
            }
        } catch (error) {
            console.error('Bonus claim error:', error);
            alert('An error occurred while claiming the bonus.');
        } finally {
            setIsClaiming(false);
        }
    };

    const filteredGames = dummyGames.filter((game) =>
        game.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        game.category.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="page-content games-page fade-in">
            <h4 className="page-title d-flex align-items-center mb-4">
                <span className="me-2 text-primary-green fw-bold hover-scale">&lt;</span> BeTx Games
            </h4>

            {/* Holiday Bonus Banner */}
            <div className="mb-4 p-3 rounded-4 d-flex align-items-center justify-content-between shadow-lg fade-in"
                 style={{ 
                     background: 'linear-gradient(135deg, rgba(212, 175, 55, 0.15) 0%, rgba(0, 0, 0, 0.9) 100%)', 
                     border: '1px solid rgba(212, 175, 55, 0.5)',
                     boxShadow: '0 4px 15px rgba(212, 175, 55, 0.15)',
                     animationDelay: '0.05s' 
                 }}>
                <div className="d-flex align-items-center gap-3">
                    <div className="bg-black rounded-circle d-flex align-items-center justify-content-center" 
                         style={{ width: '44px', height: '50px', fontSize: '22px', border: '1px solid rgba(212, 175, 55, 0.8)', boxShadow: '0 0 12px rgba(212, 175, 55, 0.4)' }}>
                        🎁
                    </div>
                    <div>
                        <h6 className="mb-1 fw-bold" style={{ fontSize: '15px', color: '#ffd700', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>Your first Bonus!</h6>
                        <p className="mb-0 text-light" style={{ fontSize: '12px' }}>Claim your free <strong style={{ color: '#00ff73' }}>$5 Bonus</strong> today.</p>
                    </div>
                </div>
                <button 
                    className="btn fw-bold hover-scale shadow"
                    style={{ backgroundColor: '#00ff73', color: '#221e1e', borderRadius: '20px', padding: '8px 16px', fontSize: '13px', border: 'none' }}
                    onClick={() => setShowBonusModal(true)}
                >
                    Add Phone No.
                </button>
            </div>

            {/* Functional Search Bar */}
            <div className="mb-4 fade-in" style={{ animationDelay: '0.1s' }}>
                <input
                    type="text"
                    className="form-control auth-input bg-black text-light scale-focus px-4 py-2 hover-scale pointer"
                    placeholder="🔍 Search for games..."
                    style={{ borderRadius: '24px', border: '1px solid #333' }}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && searchQuery.trim()) {
                            navigate(`/all-games?q=${encodeURIComponent(searchQuery.trim())}`);
                        }
                    }}
                />
            </div>

            {/* Bonus Modal */}
            {showBonusModal && (
                <>
                    <div 
                        className="modal-backdrop fade show" 
                        style={{ backgroundColor: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(5px)', zIndex: 1040 }}
                        onClick={() => setShowBonusModal(false)}
                    ></div>
                    <div className="modal fade show d-block" tabIndex={-1} style={{ zIndex: 1050 }}>
                        <div className="modal-dialog modal-dialog-centered">
                            <div className="modal-content bg-dark text-light border border-secondary shadow-lg rounded-4 overflow-hidden" style={{ animation: 'fadeUp 0.3s ease-out' }}>
                                <div className="modal-header border-0 pb-0 position-relative">
                                    <h5 className="modal-title w-100 text-center fw-bold mt-2">Add Your Phone Number</h5>
                                    <button 
                                        type="button" 
                                        className="btn-close btn-close-white position-absolute" 
                                        style={{ top: '15px', right: '15px', opacity: 0.8 }}
                                        onClick={() => setShowBonusModal(false)}
                                        aria-label="Close"
                                    ></button>
                                </div>
                                <div className="modal-body px-4 pb-4 pt-3 text-center">
                                    <p className="text-secondary small mb-4">Add your US phone number and receive a $5 bonus.</p>
                                    
                                    <div className="form-group mb-4 text-start">
                                        <div className="input-group" style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid #333' }}>
                                            <span className="input-group-text bg-black text-light border-0 px-3 fw-bold" style={{ fontSize: '16px' }}>
                                                🇺🇸 +1
                                            </span>
                                            <input 
                                                type="tel" 
                                                className="form-control auth-input bg-black text-light border-0 py-3 px-2 scale-focus"
                                                placeholder="(555) 000-0000"
                                                value={phoneNumber}
                                                onChange={(e) => setPhoneNumber(e.target.value)}
                                            />
                                        </div>
                                    </div>
                                    
                                    <button 
                                        className="btn btn-secondary w-50 py-2 fw-semibold mb-2"
                                        onClick={handleClaimBonus}
                                        disabled={isClaiming || !phoneNumber.trim()}
                                    >
                                        {isClaiming ? 'Processing...' : 'Claim $5'}
                                    </button>
                                    
                                    <span className="badge bg-secondary text-light px-3 py-1 rounded-pill opacity-75" style={{ fontSize: '11px' }}>
                                        One-time bonus
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

            <div className="d-flex justify-content-between align-items-center mb-3 fade-in" style={{ animationDelay: '0.2s' }}>
                <h5 className="section-title text-light mb-0 fw-bold">
                    {searchQuery ? `Search Results (${filteredGames.length})` : 'Popular Games'}
                </h5>
                <span
                    className="text-primary-green small hover-scale fw-bold"
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(searchQuery ? `/all-games?q=${encodeURIComponent(searchQuery)}` : '/all-games')}
                >
                    View All
                </span>
            </div>

            <div className="row g-3 mb-5 fade-in" style={{ animationDelay: '0.3s' }}>
                {filteredGames.length > 0 ? (
                    filteredGames.map((game) => (
                        <div
                            className="col-4"
                            key={game.id}
                            onClick={() => game.route ? navigate(game.route) : navigate('/all-games')}
                            style={{ cursor: 'pointer' }}
                        >
                            <div
                                className="game-thumbnail rounded d-flex flex-column justify-content-center align-items-center hover-scale shadow"
                                style={{ height: '100px', backgroundColor: '#1a1a1a', border: `1px solid ${game.color}` }}
                            >
                                <FaGamepad size={28} style={{ color: game.color, marginBottom: '8px' }} />
                                <span className="small text-light" style={{ fontSize: '10px' }}>{game.name}</span>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="col-12 text-center py-5">
                        <p className="text-secondary mb-2">No games match "{searchQuery}"</p>
                        <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary text-primary-green"
                            onClick={() => setSearchQuery('')}
                        >
                            Reset Search
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Games;
