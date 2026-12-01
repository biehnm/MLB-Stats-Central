import { useEffect, useState } from 'react';
import { getCurrentUser, logoutUser } from '../api.js';

const links = [
    { path: '/', label: 'Players' },
    { path: '/teams.html', label: 'Teams' },
    { path: '/games.html', label: 'Games' },
    { path: '/compare.html', label: 'Compare' },
];

export default function Header({ activePath }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        getCurrentUser()
            .then(setUser)
            .catch(() => setError('Unable to check login status.'))
            .finally(() => setLoading(false));
    }, []);

    async function handleLogout() {
        try {
            await logoutUser();
            window.location.href = '/';
        } catch {
            setError('Unable to log out. Please try again.');
        }
    }

    return (
        <header>
            <h1>MLB Stats Central</h1>
            <p>2026 Season Tracker</p>

            <nav className="main-nav" aria-label="Main navigation">
                <div className="nav-links">
                    {links.map(({ path, label }) => (
                        <a
                            key={path}
                            href={path}
                            aria-current={path === activePath ? 'page' : undefined}
                        >
                            {label}
                        </a>
                    ))}
                </div>

                <div className="auth-nav">
                    {!loading && (
                        user ? (
                            <>
                                <span>Welcome, {user.username}</span>

                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="logout-button"
                                >
                                    Log Out
                                </button>
                            </>
                        ) : (
                            <>
                                <a href="/login.html">Log In</a>
                                <a href="/register.html">Register</a>
                            </>
                        )
                    )}
                </div>
            </nav>

            {error && <p role="alert">{error}</p>}
        </header>
    );
}