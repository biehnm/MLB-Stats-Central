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
        <header className="site-header">
            <a className="skip-link" href="#main-content">Skip to content</a>
            <div className="header-inner">
                <div className="header-top">
                    <a className="brand" href="/">
                        <span className="brand-mark" aria-hidden="true" />
                        <span>
                            <span className="brand-name">MLB Stats Central</span>
                            <span className="brand-season">2026 Season Tracker</span>
                        </span>
                    </a>

                    <nav className="auth-nav" aria-label="Account">
                        <a href="/my-league.html" aria-current={activePath === '/my-league.html' ? 'page' : undefined}>
                            My League
                        </a>
                        {!loading && (
                            user ? (
                                <>
                                    <span className="account-name">Welcome, {user.username}</span>
                                    <button type="button" onClick={handleLogout} className="logout-button">
                                        Log Out
                                    </button>
                                </>
                            ) : (
                                <>
                                    <a href="/login.html" aria-current={activePath === '/login.html' ? 'page' : undefined}>
                                        Log In
                                    </a>
                                    <a
                                        className="register-link"
                                        href="/register.html"
                                        aria-current={activePath === '/register.html' ? 'page' : undefined}
                                    >
                                        Register
                                    </a>
                                </>
                            )
                        )}
                    </nav>
                </div>
                {error && <p className="header-message" role="alert">{error}</p>}

                <nav className="main-nav" aria-label="MLB season">
                    {links.map(({ path, label }) => (
                        <a key={path} href={path} aria-current={path === activePath ? 'page' : undefined}>
                            {label}
                        </a>
                    ))}
                </nav>
            </div>
        </header>
    );
}
