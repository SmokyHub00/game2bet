import { API_BASE_URL } from '../config';
import { useEffect, useState, useMemo } from 'react';
import { FaGamepad } from 'react-icons/fa';
import { useNavigate, useSearchParams } from 'react-router-dom';

type GameItem = {
    id: number;
    name: string;
    category: string;
    status: string;
    players: number;
    revenue: number;
    color?: string;
    route?: string;
};

const DEFAULT_GAMES: GameItem[] = [
    { id: 1, name: "Card Game", category: "Cards", status: "active", players: 1450, revenue: 4200, color: "#ff4d4f", route: "/card-game" },
    { id: 2, name: "Crash", category: "Casino", status: "active", players: 1200, revenue: 3500, color: "#36cfc9", route: "/card-game" },
    { id: 3, name: "Mines", category: "Casino", status: "active", players: 980, revenue: 2560, color: "#b37feb", route: "/card-game" },
    { id: 4, name: "Dice", category: "Dice", status: "active", players: 760, revenue: 1800, color: "#fadb14", route: "/card-game" },
    { id: 5, name: "Limbo", category: "Casino", status: "active", players: 540, revenue: 1400, color: "#52c41a", route: "/card-game" },
    { id: 6, name: "Plinko", category: "Lucky", status: "maintenance", players: 320, revenue: 1000, color: "#ff7a45", route: "/all-games" },
    { id: 7, name: "Slots", category: "Slots", status: "active", players: 890, revenue: 2900, color: "#1890ff", route: "/card-game" },
];

const CATEGORIES = ['All', 'Cards', 'Casino', 'Dice', 'Slots', 'Lucky'];

const AllGames = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const initialQuery = searchParams.get('q') || searchParams.get('search') || '';

    const [search, setSearch] = useState(initialQuery);
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [games, setGames] = useState<GameItem[]>(DEFAULT_GAMES);

    useEffect(() => {
        fetch(`${API_BASE_URL}/api/dashboard/games/?all=true`)
            .then((res) => res.json())
            .then((data) => {
                if (Array.isArray(data) && data.length > 0) {
                    const merged = data.map((g) => {
                        const match = DEFAULT_GAMES.find((d) => d.name.toLowerCase() === g.name.toLowerCase());
                        return {
                            ...g,
                            color: match?.color || '#00ff73',
                            route: match?.route || '/card-game',
                        };
                    });
                    setGames(merged);
                }
            })
            .catch(() => setGames(DEFAULT_GAMES));
    }, []);

    useEffect(() => {
        const query = searchParams.get('q') || searchParams.get('search');
        if (query !== null) {
            setSearch(query);
        }
    }, [searchParams]);

    const handleSearchChange = (val: string) => {
        setSearch(val);
        if (val) {
            setSearchParams({ q: val });
        } else {
            setSearchParams({});
        }
    };

    const filteredGames = useMemo(() => {
        return games.filter((game) => {
            const matchesSearch = game.name.toLowerCase().includes(search.toLowerCase()) ||
                game.category.toLowerCase().includes(search.toLowerCase());
            const matchesCategory = selectedCategory === 'All' || game.category.toLowerCase() === selectedCategory.toLowerCase();
            return matchesSearch && matchesCategory;
        });
    }, [games, search, selectedCategory]);

    const handleOpenGame = (game: GameItem) => {
        if (game.status === 'maintenance') {
            alert('This game is currently under maintenance. Please check back soon!');
            return;
        }
        navigate(game.route || '/card-game');
    };

    return (
        <div className="page-content games-page fade-in">
            <div className="d-flex align-items-center mb-4">
                <span className="text-secondary fw-bold hover-scale me-3" style={{ cursor: 'pointer', fontSize: '20px' }} onClick={() => navigate(-1)}>←</span>
                <h4 className="page-title mb-0 fw-bold">All Games</h4>
            </div>

            {/* Interactive Search Bar */}
            <div className="mb-4">
                <input
                    type="text"
                    className="form-control auth-input bg-black text-light scale-focus px-4 py-3 shadow-lg"
                    placeholder="🔍 What do you want to play?"
                    style={{ borderRadius: '24px', border: '1px solid var(--primary-green)' }}
                    value={search}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    autoFocus
                />
            </div>

            {/* Category Filter Pills */}
            <div className="d-flex flex-wrap gap-2 mb-4 pb-2">
                {CATEGORIES.map((cat) => (
                    <button
                        key={cat}
                        type="button"
                        className={`btn btn-sm rounded-pill px-3 py-1 fw-semibold ${
                            selectedCategory === cat
                                ? 'btn-primary-green'
                                : 'btn-outline-secondary text-secondary bg-dark'
                        }`}
                        style={{ fontSize: '12px' }}
                        onClick={() => setSelectedCategory(cat)}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            {/* Games Grid */}
            <div className="row g-3 mb-5">
                {filteredGames.length > 0 ? (
                    filteredGames.map((game) => (
                        <div className="col-4 fade-in" key={game.id}>
                            <div
                                className="game-thumbnail rounded d-flex flex-column justify-content-center align-items-center hover-scale shadow"
                                style={{
                                    height: '108px',
                                    backgroundColor: game.status === 'maintenance' ? '#181818' : '#1a1a1a',
                                    border: `1px solid ${game.status === 'maintenance' ? '#ff4d4f' : (game.color || '#00ff73')}`,
                                    opacity: game.status === 'maintenance' ? 0.7 : 1,
                                    cursor: game.status === 'maintenance' ? 'not-allowed' : 'pointer',
                                }}
                                onClick={() => handleOpenGame(game)}
                            >
                                <FaGamepad size={28} style={{ color: game.status === 'maintenance' ? '#ff4d4f' : (game.color || '#00ff73'), marginBottom: '6px' }} />
                                <span className="small text-light fw-bold" style={{ fontSize: '11px' }}>{game.name}</span>
                                <span className="text-secondary" style={{ fontSize: '9px' }}>{game.category}</span>
                                {game.status === 'maintenance' && (
                                    <small className="text-danger mt-1" style={{ fontSize: '9px' }}>Maintenance</small>
                                )}
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="col-12 text-center py-5">
                        <p className="text-secondary mb-2">No games match '{search}'</p>
                        <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary text-primary-green"
                            onClick={() => {
                                handleSearchChange('');
                                setSelectedCategory('All');
                            }}
                        >
                            View All Games
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AllGames;
