import { useEffect, useState } from 'react';
import { FaGamepad } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

type GameItem = {
    id: number;
    name: string;
    category: string;
    status: string;
    players: number;
    revenue: number;
};

const AllGames = () => {
    const navigate = useNavigate();
    const [search, setSearch] = useState('');
    const [games, setGames] = useState<GameItem[]>([]);

    useEffect(() => {
        fetch('http://localhost:8000/api/dashboard/games/')
            .then((res) => res.json())
            .then((data) => setGames(Array.isArray(data) ? data : []))
            .catch(() => setGames([]));
    }, []);

    const filteredGames = games.filter((game) =>
        game.name.toLowerCase().includes(search.toLowerCase())
    );

    const handleOpenGame = (game: GameItem) => {
        if (game.status === 'maintenance') {
            alert('This game is under maintenance and cannot be opened right now.');
            return;
        }
        navigate('/card-game');
    };

    return (
        <div className="page-content games-page fade-in">
            <div className="d-flex align-items-center mb-4">
                <span className="text-secondary fw-bold hover-scale me-3" style={{ cursor: 'pointer', fontSize: '20px' }} onClick={() => navigate(-1)}>←</span>
                <h4 className="page-title mb-0 fw-bold">All Games</h4>
            </div>

            <div className="mb-4">
                <input
                    type="text"
                    className="form-control auth-input bg-black text-light scale-focus px-4 py-3 shadow-lg"
                    placeholder="🔍 What do you want to play?"
                    style={{ borderRadius: '24px', border: '1px solid var(--primary-green)' }}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    autoFocus
                />
            </div>

            <div className="row g-3 mb-5">
                {filteredGames.length > 0 ? (
                    filteredGames.map((game) => (
                        <div className="col-4 fade-in" key={game.id}>
                            <div
                                className="game-thumbnail rounded d-flex flex-column justify-content-center align-items-center"
                                style={{
                                    height: '100px',
                                    backgroundColor: game.status === 'maintenance' ? '#181818' : '#1a1a1a',
                                    border: `1px solid ${game.status === 'maintenance' ? '#ff4d4f' : '#00ff73'}`,
                                    opacity: game.status === 'maintenance' ? 0.7 : 1,
                                    cursor: game.status === 'maintenance' ? 'not-allowed' : 'pointer',
                                    filter: game.status === 'maintenance' ? 'grayscale(0.2)' : 'none',
                                }}
                                onClick={() => handleOpenGame(game)}
                            >
                                <FaGamepad size={28} style={{ color: game.status === 'maintenance' ? '#ff4d4f' : '#00ff73', marginBottom: '8px' }} />
                                <span className="small text-light" style={{ fontSize: '10px' }}>{game.name}</span>
                                {game.status === 'maintenance' && (
                                    <small className="text-danger mt-1" style={{ fontSize: '9px' }}>Maintenance</small>
                                )}
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="col-12 text-center py-5">
                        <span className="text-secondary">No games match '{search}'</span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AllGames;
