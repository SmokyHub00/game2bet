import { API_BASE_URL } from '../config';
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import '../CardGame.css';

interface GameSession {
    id: number;
    user_id: number;
    entry_fee: number;
    bet_amount: number;
    status: string;
    player_card: string | null;
    ai_card: string | null;
    result: string;
    winnings: number;
}

const CardGame = () => {
    const navigate = useNavigate();
    const [currentGame, setCurrentGame] = useState<GameSession | null>(null);
    const [betAmount, setBetAmount] = useState('100');
    const [gameStarted, setGameStarted] = useState(false);
    const [gameResult, setGameResult] = useState<string | null>(null);
    const [userBalance, setUserBalance] = useState(0);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    const cards = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
    const suits = ['♠', '♥', '♦', '♣'];

    const getStoredUser = () => {
        try {
            const storedUser = localStorage.getItem('user');
            return storedUser ? JSON.parse(storedUser) : {};
        } catch {
            return {};
        }
    };

    const user = useMemo(() => getStoredUser(), []);
    const userId = Number(user?.id ?? 0);

    useEffect(() => {
        if (!userId) {
            setUserBalance(0);
            setMessage('Please log in to play the card game.');
            return;
        }

        loadUserBalance();
    }, [userId]);

    const loadUserBalance = async () => {
        try {
            const storedUser = getStoredUser();
            if (storedUser?.play_credits !== undefined) {
                setUserBalance(Number(storedUser.play_credits || 0));
                return;
            }

            const response = await fetch(`${API_BASE_URL}/api/dashboard/users/`);
            const data = await response.json();
            const currentUser = Array.isArray(data)
                ? data.find((item: any) => Number(item.id) === userId)
                : null;

            if (currentUser) {
                setUserBalance(Number(currentUser.play_credits || 0));
                const updatedUser = { ...storedUser, play_credits: Number(currentUser.play_credits || 0) };
                localStorage.setItem('user', JSON.stringify(updatedUser));
            } else {
                setUserBalance(0);
            }
        } catch (error) {
            console.error('Error loading points:', error);
            setUserBalance(0);
        }
    };

    const startGame = async () => {
        if (!userId) {
            setMessage('Please log in before starting a card game.');
            navigate('/login');
            return;
        }

        if (!betAmount || parseFloat(betAmount) <= 0) {
            setMessage('Please enter a valid bet amount');
            return;
        }

        setLoading(true);
        setMessage('');
        try {
            const response = await fetch(`${API_BASE_URL}/api/card-game/start/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: userId,
                    bet_amount: parseFloat(betAmount),
                }),
            });

            const data = await response.json();
            if (response.ok) {
                setCurrentGame(data.game);
                setUserBalance(data.user_balance);
                const updatedUser = { ...getStoredUser(), play_credits: data.user_balance };
                localStorage.setItem('user', JSON.stringify(updatedUser));
                localStorage.setItem('playCredits', String(data.user_balance));
                setGameStarted(true);
                setGameResult(null);
                setMessage('Game started! Select a card to play.');
            } else {
                setMessage(data.detail || 'Failed to start game');
            }
        } catch (error) {
            setMessage('Error starting game: ' + (error as any).message);
        } finally {
            setLoading(false);
        }
    };

    const playCard = async (card: string) => {
        if (!currentGame) return;

        setLoading(true);
        try {
            console.log('[CardGame] Playing card:', card, 'Game ID:', currentGame.id);
            const response = await fetch(`${API_BASE_URL}/api/card-game/play/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    game_id: currentGame.id,
                    player_card: card,
                }),
            });

            const data = await response.json();
            console.log('[CardGame] Response:', data);
            console.log('[CardGame] User Balance from API:', data.user_balance);
            console.log('[CardGame] Winnings from API:', data.winnings);
            console.log('[CardGame] Result:', data.result);
            
            if (response.ok) {
                console.log('[CardGame] Game object:', data.game);
                setCurrentGame(data.game);
                setGameResult(data.result);
                setUserBalance(data.user_balance);
                console.log('[CardGame] Updated userBalance state to:', data.user_balance);
                const updatedUser = { ...getStoredUser(), play_credits: data.user_balance };
                localStorage.setItem('user', JSON.stringify(updatedUser));
                localStorage.setItem('playCredits', String(data.user_balance));
                console.log('[CardGame] Updated localStorage with balance:', data.user_balance);
                setMessage(`You played ${card}, AI played ${data.ai_card}. Result: ${data.result.toUpperCase()}`);
            } else {
                setMessage(data.detail || 'Failed to play card');
            }
        } catch (error) {
            console.error('[CardGame] Error:', error);
            setMessage('Error playing card: ' + (error as any).message);
        } finally {
            setLoading(false);
        }
    };

    const playAgain = () => {
        setGameStarted(false);
        setCurrentGame(null);
        setGameResult(null);
        setMessage('');
    };

    const getCardColor = (suit: string) => {
        return (suit === '♥' || suit === '♦') ? '#ff4d4f' : '#000';
    };

    return (
        <div className="page-content card-game-page fade-in">
            <div className="card-game-header">
                <button className="back-btn" onClick={() => navigate('/')}>
                    <FaArrowLeft /> Back
                </button>
                <h4 className="page-title fw-bold">🎴 Card Game vs AI</h4>
                <div className="balance-display">
                    <span className="text-primary-green fw-bold">Points: {userBalance.toFixed(2)} pts</span>
                </div>
            </div>

            {!gameStarted ? (
                <div className="game-setup fade-in" style={{ animationDelay: '0.2s' }}>
                    <div className="setup-card">
                        <h5 className="text-center text-light mb-4">How to Play</h5>
                        <div className="rules text-light small">
                            <p>✨ <strong>Entry Fee:</strong> 20 points</p>
                            <p>🎰 <strong>Bet Amount:</strong> Your chosen amount</p>
                            <p>🎯 <strong>Win Condition:</strong> Play a higher card than AI</p>
                            <p>🏆 <strong>Winnings:</strong> 2x your bet if you win</p>
                            <p>🤝 <strong>Tie:</strong> Get your bet back</p>
                            <p>😞 <strong>Loss:</strong> You lose your bet</p>
                        </div>

                        <div className="mt-4">
                            <label className="text-light small mb-2">Bet Amount (points):</label>
                            <div className="input-group mb-3">
                                <input
                                    type="number"
                                    className="form-control bg-dark text-light border-secondary"
                                    placeholder="Enter bet amount"
                                    value={betAmount}
                                    onChange={(e) => setBetAmount(e.target.value)}
                                    disabled={loading}
                                    min="1"
                                />
                            </div>

                            <div className="cost-breakdown text-light small mb-3">
                                <p>Entry Fee: <span className="text-primary-green">20 pts</span></p>
                                <p>Bet Amount: <span className="text-primary-green">{betAmount || 0} pts</span></p>
                                <p className="fw-bold">Total Cost: <span className="text-primary-green">{(20 + (parseFloat(betAmount) || 0)).toFixed(2)} pts</span></p>
                            </div>

                            {message && <div className="alert alert-warning small mb-3">{message}</div>}

                            <button
                                className="btn btn-success w-100 fw-bold"
                                onClick={startGame}
                                disabled={loading}
                            >
                                {loading ? 'Starting...' : 'Start Game'}
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="game-playing fade-in" style={{ animationDelay: '0.2s' }}>
                    <div className="game-info text-center mb-4">
                        <p className="text-light small">
                            Playing with {currentGame?.bet_amount} point bet
                        </p>
                    </div>

                    {gameResult ? (
                        <div className={`result-container result-${gameResult}`}>
                            <h3 className={`result-text result-${gameResult}`}>
                                {gameResult === 'won' && '🎉 YOU WON! 🎉'}
                                {gameResult === 'lost' && '😞 YOU LOST 😞'}
                                {gameResult === 'tie' && '🤝 TIE 🤝'}
                            </h3>
                            <div className="cards-comparison">
                                <div className="card-box">
                                    <p className="text-light small mb-2">Your Card</p>
                                    <div className={`large-card player-card`}>
                                        <div className="card-value">{currentGame?.player_card}</div>
                                    </div>
                                </div>
                                <div className="vs-text text-light fw-bold">VS</div>
                                <div className="card-box">
                                    <p className="text-light small mb-2">AI Card</p>
                                    <div className={`large-card ai-card`}>
                                        <div className="card-value">{currentGame?.ai_card}</div>
                                    </div>
                                </div>
                            </div>

                            <div className="result-details text-center text-light">
                                {gameResult === 'won' && (
                                    <p className="text-success fw-bold">You won {currentGame?.winnings} points! 🎊</p>
                                )}
                                {gameResult === 'lost' && (
                                    <p className="text-danger fw-bold">You lost your bet of {currentGame?.bet_amount} points</p>
                                )}
                                {gameResult === 'tie' && (
                                    <p className="text-warning fw-bold">You got your bet back: {currentGame?.bet_amount} points</p>
                                )}
                                <p className="small mt-2">New Balance: <span className="text-primary-green fw-bold">{userBalance.toFixed(2)} pts</span></p>
                            </div>

                            <button
                                className="btn btn-primary w-100 fw-bold mt-4"
                                onClick={playAgain}
                            >
                                Play Again
                            </button>
                        </div>
                    ) : (
                        <div className="card-selection">
                            <p className="text-light text-center mb-4">Select a card to play:</p>
                            <div className="cards-grid">
                                {cards.map((card) => (
                                    <div key={card} className="card-option" onClick={() => playCard(card)} style={{ cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.5 : 1 }}>
                                        <div className="card-display">
                                            <div className="card-inner">
                                                {suits.map((suit, idx) => (
                                                    <div
                                                        key={idx}
                                                        style={{
                                                            color: getCardColor(suit),
                                                            fontSize: idx === 0 ? '24px' : '12px',
                                                            opacity: idx === 0 ? 1 : 0.5,
                                                        }}
                                                    >
                                                        {card} {suit}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default CardGame;

