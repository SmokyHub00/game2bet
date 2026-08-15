
import { NavLink } from 'react-router-dom';
import { FaGamepad, FaWallet, FaUserFriends, FaRegCommentDots } from 'react-icons/fa';

const BottomNav = () => {
    return (
        <div className="bottom-nav">
            <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <FaGamepad className="nav-icon" />
                <span className="nav-label">Games</span>
            </NavLink>
            <NavLink to="/wallet" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <FaWallet className="nav-icon" />
                <span className="nav-label">Wallet</span>
            </NavLink>
            <NavLink to="/referrals" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <FaUserFriends className="nav-icon" />
                <span className="nav-label">Referrals</span>
            </NavLink>
            <NavLink to="/chat" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <FaRegCommentDots className="nav-icon" />
                <span className="nav-label">Chat</span>
            </NavLink>
        </div>
    );
};

export default BottomNav;
