import { API_BASE_URL } from '../config';
import { useEffect, useMemo, useState } from 'react';
import { FaCopy, FaUsers } from 'react-icons/fa';

interface ReferralRecord {
    id: number;
    referrer_email: string;
    referrer_name: string;
    referred_email: string;
    referred_name: string;
    amount: number;
    status: string;
    created_at: string;
}

const Referrals = () => {
    const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
    const [copied, setCopied] = useState(false);

    const currentUser = useMemo(() => {
        const stored = localStorage.getItem('user');
        if (!stored) return null;
        try {
            return JSON.parse(stored);
        } catch {
            return null;
        }
    }, []);

    const referralCode = currentUser?.referral_code || 'NO-CODE';
    const myPoints = Number(localStorage.getItem('playCredits') || currentUser?.play_credits || 0);

    useEffect(() => {
        const fetchReferrals = async () => {
            if (!currentUser?.id) return;

            try {
                const response = await fetch(`${API_BASE_URL}/api/dashboard/referrals/`);
                if (!response.ok) return;
                const data = await response.json();
                setReferrals(Array.isArray(data) ? data.filter((item: ReferralRecord) => item.referrer_email === currentUser.email) : []);
            } catch (error) {
                console.error('Failed to load referrals:', error);
            }
        };

        fetchReferrals();
    }, [currentUser]);

    const totalEarned = referrals.reduce((total, referral) => total + Number(referral.amount || 0), 0);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(referralCode);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch (error) {
            console.error('Copy failed:', error);
        }
    };

    return (
        <div className="page-content">
            <h4 className="page-title mb-4 fw-bold">Refer & Earn</h4>

            <div className="card-box mb-4 bg-dark border-primary-green text-center">
                <FaUsers size={40} className="text-primary-green mb-3" />
                <h5 className="text-light mb-2">Invite Friends</h5>
                <p className="text-secondary small mb-3">Use your code and earn 50 points for each active referral. The new user gets 20 points.</p>

                <div className="d-flex align-items-center bg-black p-2 rounded border border-secondary">
                    <span className="text-primary-green fw-bold ms-2 flex-grow-1 text-start">{referralCode}</span>
                    <button className="btn btn-sm btn-primary-green" onClick={handleCopy}>
                        <FaCopy /> {copied ? 'Copied' : 'Copy'}
                    </button>
                </div>
            </div>

            <div className="d-flex justify-content-between mb-3 text-secondary px-2">
                <span>My Referrals ({referrals.length})</span>
                <span>Total Earned: <span className="text-primary-green">{totalEarned.toFixed(2)} pts</span></span>
            </div>

            <div className="d-flex flex-column gap-2 mb-4">
                {referrals.length === 0 ? (
                    <div className="card-box p-3 text-center text-secondary">
                        No referrals yet. Share your code to get started.
                    </div>
                ) : (
                    referrals.map((referral) => (
                        <div key={referral.id} className="card-box p-3 d-flex justify-content-between align-items-center">
                            <div>
                                <h6 className="mb-0 text-light">{referral.referred_name || referral.referred_email}</h6>
                                <small className="text-secondary">{new Date(referral.created_at).toLocaleDateString()}</small>
                            </div>
                            <span className="text-primary-green fw-bold">+{Number(referral.amount || 0).toFixed(2)} pts</span>
                        </div>
                    ))
                )}
            </div>

            <div className="card-box p-3 text-center mt-3">
                <div className="text-secondary small mb-1">Current bonus balance</div>
                <div className="text-primary-green fw-bold fs-4">{myPoints.toFixed(2)} pts</div>
            </div>
        </div>
    );
};

export default Referrals;
