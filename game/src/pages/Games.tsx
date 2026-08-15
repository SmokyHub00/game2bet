import { FaGamepad } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

const dummyGames = [
    { id: 1, name: "Card Game", color: "#ff4d4f", route: "/card-game" },
    { id: 2, name: "Crash", color: "#36cfc9" },
    { id: 3, name: "Mines", color: "#b37feb" },
    { id: 4, name: "Dice", color: "#fadb14" },
    { id: 5, name: "Limbo", color: "#52c41a" },
    { id: 6, name: "Plinko", color: "#ff7a45" },
    { id: 7, name: "Slots", color: "#1890ff" },
];

const Games = () => {
    const navigate = useNavigate();

    return (
        <div className="page-content games-page fade-in">
            <h4 className="page-title d-flex align-items-center mb-4">
                <span className="me-2 text-primary-green fw-bold hover-scale">&lt;</span> BeTx Games
            </h4>

            <div className="mb-4 fade-in" style={{ animationDelay: '0.1s' }}>
                <input
                    type="text"
                    className="form-control auth-input bg-black text-light scale-focus px-4 py-2 hover-scale pointer"
                    placeholder="🔍 Search for games..."
                    style={{ borderRadius: '24px', border: '1px solid #333', cursor: 'pointer' }}
                    onClick={() => navigate('/all-games')}
                    readOnly
                />
            </div>

            <div className="d-flex justify-content-between align-items-center mb-3 fade-in" style={{ animationDelay: '0.2s' }}>
                <h5 className="section-title text-light mb-0 fw-bold">Popular Games</h5>
                <span className="text-primary-green small hover-scale fw-bold" style={{ cursor: 'pointer' }} onClick={() => navigate('/all-games')}>View All</span>
            </div>

            <div className="row g-3 mb-5 fade-in" style={{ animationDelay: '0.3s' }}>
                {dummyGames.map(game => (
                    <div className="col-4" key={game.id} onClick={() => game.route ? navigate(game.route) : navigate('/all-games')} style={{ cursor: 'pointer' }}>
                        <div
                            className="game-thumbnail rounded d-flex flex-column justify-content-center align-items-center hover-scale shadow"
                            style={{ height: '100px', backgroundColor: '#1a1a1a', border: `1px solid ${game.color}` }}
                        >
                            <FaGamepad size={28} style={{ color: game.color, marginBottom: '8px' }} />
                            <span className="small text-light" style={{ fontSize: '10px' }}>{game.name}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Games;
