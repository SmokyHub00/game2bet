import { useEffect, useState } from 'react';
import { useBalance } from '../context/BalanceContext';

const Wallet = () => {
    const { balance, setBalance, deposit, withdraw } = useBalance();
    const [amount, setAmount] = useState('');
    const [feedback, setFeedback] = useState('');
    const [playCredits, setPlayCredits] = useState<number>(() => {
        try {
            const storedUser = localStorage.getItem('user');
            if (storedUser) {
                const parsed = JSON.parse(storedUser);
                return Number(parsed.play_credits || 0);
            }
        } catch {}
        return 0;
    });
    const [showConvertModal, setShowConvertModal] = useState(false);
    const [convertMode, setConvertMode] = useState<'cash-to-points' | 'points-to-cash'>('cash-to-points');
    const [convertAmount, setConvertAmount] = useState('');
    const [convertFeedback, setConvertFeedback] = useState('');

    const getStoredUser = () => {
        const storedUser = localStorage.getItem('user');
        if (!storedUser) return null;

        try {
            return JSON.parse(storedUser);
        } catch (err) {
            console.error('Failed to parse user data:', err);
            return null;
        }
    };

    const syncUserBalance = (nextBalance: number, nextPoints?: number) => {
        const storedUser = getStoredUser();
        if (!storedUser) return;

        const currentPoints = Number(storedUser.play_credits ?? 0);
        const updatedUser = {
            ...storedUser,
            balance: nextBalance,
            play_credits: nextPoints ?? currentPoints,
        };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        // Keep playCredits in sync for legacy reads (CardGame.tsx)
        if (nextPoints !== undefined) {
            localStorage.setItem('playCredits', String(nextPoints));
            setPlayCredits(nextPoints);
        }
        setBalance(nextBalance);
    };

    const refreshWalletState = () => {
        const storedUser = getStoredUser();
        if (storedUser?.balance !== undefined) {
            setBalance(Number(storedUser.balance));
        }
        if (storedUser?.play_credits !== undefined) {
            setPlayCredits(Number(storedUser.play_credits));
        }
    };

    useEffect(() => {
        refreshWalletState();
    }, []);

    const handleAction = async (type: 'deposit' | 'withdraw') => {
        const val = parseFloat(amount);
        if (!val || val <= 0) {
            setFeedback('Please enter a valid amount.');
            setTimeout(() => setFeedback(''), 2000);
            return;
        }

        const storedUser = getStoredUser();
        if (!storedUser?.id) {
            setFeedback('Please log in first.');
            setTimeout(() => setFeedback(''), 2000);
            return;
        }

        const currentBalance = Number(storedUser.balance ?? balance ?? 0);
        if (type === 'withdraw' && val > currentBalance) {
            setFeedback('Insufficient funds.');
            setTimeout(() => setFeedback(''), 2000);
            return;
        }

        try {
            console.log(`[Wallet] Initiating ${type} request for $${val}...`);
            const response = await fetch('http://localhost:8000/api/wallet/transaction/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    user_id: storedUser.id,
                    amount: val,
                    transaction_type: type,
                }),
            });

            console.log(`[Wallet] Response status: ${response.status}`);

            const contentType = response.headers.get('content-type') || '';
            let data: any = null;

            if (contentType.includes('application/json')) {
                data = await response.json();
            } else {
                const text = await response.text();
                console.error(`[Wallet] Non-JSON response: ${text.substring(0, 100)}`);
                if (text.includes('<!DOCTYPE') || text.includes('<html')) {
                    throw new Error('Backend API is not responding. Please make sure Django is running on http://localhost:8000.');
                }
                throw new Error(text || 'Transaction failed');
            }

            if (!response.ok) {
                throw new Error(data.detail || 'Transaction failed');
            }

            if (type === 'deposit') {
                deposit(val);
                const nextBalance = currentBalance + val;
                // Deposit only adds to cash — user must explicitly convert to play credits
                syncUserBalance(nextBalance);
                setFeedback(`Successfully deposited $${val.toFixed(2)}`);
            } else {
                withdraw(val);
                const nextBalance = currentBalance - val;
                syncUserBalance(nextBalance);
                setFeedback(`Successfully withdrew $${val.toFixed(2)}`);
            }

            setAmount('');
            setTimeout(() => setFeedback(''), 2500);
        } catch (err) {
            console.error(`[Wallet] ${type} failed:`, err);
            setFeedback(err instanceof Error ? err.message : 'Wallet transaction failed');
            setTimeout(() => setFeedback(''), 2500);
        }
    };

    const handleConvertConfirm = async () => {
        const val = parseFloat(convertAmount);
        const currentBalance = Number(getStoredUser()?.balance ?? balance ?? 0);
        const currentCredits = Number(localStorage.getItem('playCredits') || 0);

        if (!val || val <= 0) {
            setConvertFeedback('Please enter a valid amount.');
            return;
        }

        const storedUser = getStoredUser();
        if (!storedUser?.id) {
            setFeedback('Please log in first.');
            setTimeout(() => setFeedback(''), 2000);
            return;
        }

        try {
            const transactionType = convertMode === 'cash-to-points' ? 'conversion' : 'points_to_cash';

            if (convertMode === 'cash-to-points' && val > currentBalance) {
                setConvertFeedback(`Points must be equal to or less than your available cash ($${currentBalance.toFixed(2)}).`);
                return;
            }

            if (convertMode === 'points-to-cash' && val > currentCredits) {
                setConvertFeedback(`You only have ${currentCredits.toFixed(2)} play credits available.`);
                return;
            }

            console.log(`[Wallet] Initiating ${transactionType} request for $${val}...`);
            const response = await fetch('http://localhost:8000/api/wallet/transaction/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    user_id: storedUser.id,
                    amount: val,
                    transaction_type: transactionType,
                }),
            });

            console.log(`[Wallet] Response status: ${response.status}`);

            const contentType = response.headers.get('content-type') || '';
            let data: any = null;

            if (contentType.includes('application/json')) {
                data = await response.json();
            } else {
                const text = await response.text();
                console.error(`[Wallet] Non-JSON response: ${text.substring(0, 100)}`);
                if (text.includes('<!DOCTYPE') || text.includes('<html')) {
                    throw new Error('Backend API is not responding. Please make sure Django is running on http://localhost:8000.');
                }
                throw new Error(text || 'Conversion failed');
            }

            if (!response.ok) {
                throw new Error(data.detail || 'Conversion failed');
            }

            if (convertMode === 'cash-to-points') {
                const nextBalance = currentBalance - val;
                const nextCredits = currentCredits + val;
                syncUserBalance(nextBalance, nextCredits);
                setFeedback(`Converted $${val.toFixed(2)} into ${val.toFixed(2)} play credits`);
            } else {
                const nextBalance = currentBalance + val;
                const nextCredits = currentCredits - val;
                syncUserBalance(nextBalance, nextCredits);
                setFeedback(`Converted ${val.toFixed(2)} play credits into $${val.toFixed(2)} cash`);
            }

            setShowConvertModal(false);
            setConvertAmount('');
            setConvertMode('cash-to-points');
            setTimeout(() => setFeedback(''), 3000);
        } catch (err) {
            console.error('Conversion failed:', err);
            setFeedback(err instanceof Error ? err.message : 'Conversion failed');
            setTimeout(() => setFeedback(''), 2500);
        }
    };

    const cashValue = Number(getStoredUser()?.balance ?? balance ?? 0);

    return (
        <div className="page-content px-3 pt-4 fade-in">
            <h4 className="page-title mb-4 fw-bold">My Wallet</h4>

            <div className="card-box mb-4 d-flex align-items-center justify-content-between p-0 overflow-hidden bg-black shadow" style={{ border: '1px solid #333', borderRadius: '16px' }}>
                <div className="flex-grow-1 text-center py-3" style={{ borderRight: '1px solid #333' }}>
                    <small className="text-secondary" style={{ fontSize: '11px', letterSpacing: '1px' }}>CASH</small>
                    <h3 className="mb-0 mt-1 fw-bold text-light">${cashValue.toFixed(2)}</h3>
                </div>
                <div className="flex-grow-1 text-center py-3">
                    <small className="text-secondary" style={{ fontSize: '11px', letterSpacing: '1px' }}>PLAY CREDITS</small>
                    <h3 className="mb-0 mt-1 fw-bold text-primary-green">{playCredits.toFixed(2)} <span style={{ fontSize: '14px', fontWeight: 'normal' }}>cr</span></h3>
                </div>
            </div>

            {feedback && <div className="alert alert-success text-center shadow-lg border-primary-green bg-black text-primary-green py-2 px-3 fw-bold mb-3 fade-in" style={{ borderRadius: '12px' }}>{feedback}</div>}

            <div className="card-box bg-black p-4 shadow" style={{ borderRadius: '16px' }}>
                <h6 className="text-light mb-3 fw-bold">Enter Amount</h6>

                <div className="mb-4">
                    <input
                        type="number"
                        className="form-control auth-input text-primary-green fw-bold text-center py-3 scale-focus shadow-sm"
                        style={{ fontSize: '24px', background: '#111', border: '1px solid var(--primary-green)', borderRadius: '12px', transition: 'all 0.3s' }}
                        placeholder="$0.00"
                        value={amount}
                        onChange={e => setAmount(e.target.value)}
                    />
                </div>

                <div className="row g-3">
                    <div className="col-6">
                        <button
                            className="btn btn-primary-green w-100 py-3 fw-bold hover-scale shadow"
                            style={{ borderRadius: '12px', transition: 'all 0.2s', boxShadow: '0 4px 15px rgba(0, 255, 115, 0.2)' }}
                            onClick={() => handleAction('deposit')}
                        >
                            Deposit
                        </button>
                    </div>
                    <div className="col-6">
                        <button
                            className="btn btn-primary-green w-100 py-3 fw-bold hover-scale shadow"
                            style={{ borderRadius: '12px', transition: 'all 0.2s', boxShadow: '0 4px 15px rgba(0, 255, 115, 0.2)' }}
                            onClick={() => handleAction('withdraw')}
                        >
                            Withdraw
                        </button>
                    </div>
                    <div className="col-12">
                        <button
                            className="btn w-100 py-3 fw-bold text-dark hover-scale shadow"
                            style={{ borderRadius: '12px', transition: 'all 0.2s', background: '#00ff73', boxShadow: '0 4px 15px rgba(0, 255, 115, 0.2)' }}
                            onClick={() => {
                                setConvertMode('cash-to-points');
                                setConvertFeedback('');
                                setConvertAmount('');
                                setShowConvertModal(true);
                            }}
                        >
                            Convert Cash to Play Credits
                        </button>
                    </div>
                    <div className="col-12">
                        <button
                            className="btn btn-outline-light w-100 py-3 fw-bold hover-scale shadow"
                            style={{ borderRadius: '12px', transition: 'all 0.2s' }}
                            onClick={() => {
                                setConvertMode('points-to-cash');
                                setConvertFeedback('');
                                setConvertAmount('');
                                setShowConvertModal(true);
                            }}
                        >
                            Convert Points to Cash
                        </button>
                    </div>
                </div>
            </div>

            {showConvertModal && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(0,0,0,0.7)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000,
                    padding: '20px'
                }}>
                    <div style={{
                        width: '100%',
                        maxWidth: '380px',
                        background: '#161616',
                        border: '1px solid #2f2f2f',
                        borderRadius: '16px',
                        padding: '24px',
                        boxShadow: '0 8px 30px rgba(0,0,0,0.4)'
                    }}>
                        <h5 style={{ color: '#00ff73', marginBottom: '16px' }}>
                            {convertMode === 'cash-to-points' ? 'Convert Cash to Points' : 'Convert Points to Cash'}
                        </h5>
                        {convertMode === 'cash-to-points' ? (
                            <>
                                <p style={{ color: '#ddd', marginBottom: '12px' }}>
                                    Available cash: <strong>${cashValue.toFixed(2)}</strong>
                                </p>
                                <p style={{ color: '#ddd', marginBottom: '8px' }}>
                                    Valid range: <strong>$1.00</strong> to <strong>${cashValue.toFixed(2)}</strong>
                                </p>
                                <p style={{ color: '#ddd', marginBottom: '18px' }}>
                                    Points must be equal to or less than your cash balance.
                                </p>
                            </>
                        ) : (
                            <>
                                <p style={{ color: '#ddd', marginBottom: '12px' }}>
                                    Available points: <strong>{playCredits.toFixed(2)} pts</strong>
                                </p>
                                <p style={{ color: '#ddd', marginBottom: '8px' }}>
                                    Valid range: <strong>1.00 pts</strong> to <strong>{playCredits.toFixed(2)} pts</strong>
                                </p>
                                <p style={{ color: '#ddd', marginBottom: '18px' }}>
                                    Converting points back to cash adds the amount to your balance.
                                </p>
                            </>
                        )}

                        {convertFeedback && (
                            <div style={{
                                background: 'rgba(255, 77, 77, 0.12)',
                                border: '1px solid rgba(255, 77, 77, 0.5)',
                                color: '#ff9a9a',
                                borderRadius: '10px',
                                padding: '10px 12px',
                                marginBottom: '12px',
                                fontSize: '13px'
                            }}>
                                {convertFeedback}
                            </div>
                        )}

                        <input
                            type="number"
                            value={convertAmount}
                            onChange={(e) => {
                                setConvertAmount(e.target.value);
                                setConvertFeedback('');
                            }}
                            placeholder={convertMode === 'cash-to-points' ? 'Enter cash amount' : 'Enter points amount'}
                            style={{
                                width: '100%',
                                background: '#111',
                                border: '1px solid #333',
                                borderRadius: '10px',
                                color: '#fff',
                                padding: '12px 14px',
                                marginBottom: '18px'
                            }}
                        />

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                            <button
                                onClick={() => {
                                    setShowConvertModal(false);
                                    setConvertMode('cash-to-points');
                                    setConvertAmount('');
                                    setConvertFeedback('');
                                }}
                                style={{
                                    background: '#333',
                                    color: '#fff',
                                    border: 'none',
                                    borderRadius: '10px',
                                    padding: '10px',
                                    cursor: 'pointer'
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleConvertConfirm}
                                style={{
                                    background: '#00ff73',
                                    color: '#000',
                                    border: 'none',
                                    borderRadius: '10px',
                                    padding: '10px',
                                    cursor: 'pointer',
                                    fontWeight: 'bold'
                                }}
                            >
                                {convertMode === 'cash-to-points' ? 'Convert' : 'Cash Out'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Wallet;
