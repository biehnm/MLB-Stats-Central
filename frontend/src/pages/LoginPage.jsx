import { useState } from 'react';
import { loginUser } from '../api.js';

export default function LoginPage() {
    const fromLeague = new URLSearchParams(window.location.search).get('next') === 'league';
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    async function handleLogin(event) {
        event.preventDefault();
        setError('');
        setLoading(true);

        try {
            await loginUser(username, password);
            window.location.href = fromLeague ? '/my-league.html' : '/';
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <section className="results-section auth-section">
            <h1>Log In</h1>
            <p>Log in to your MLB Stats Central account.</p>

            <form className="auth-form" onSubmit={handleLogin}>
                <label>
                    Username
                    <input
                        type="text"
                        value={username}
                        onChange={event => setUsername(event.target.value)}
                        autoComplete="username"
                        required
                    />
                </label>

                <label>
                    Password
                    <input
                        type="password"
                        value={password}
                        onChange={event => setPassword(event.target.value)}
                        autoComplete="current-password"
                        required
                    />
                </label>

                {error && (
                    <p className="error-message" role="alert">{error}</p>
                )}

                <button type="submit" disabled={loading}>
                    {loading ? 'Logging in...' : 'Log In'}
                </button>
            </form>

            <p className="auth-link">
                Don't have an account?{' '}
                <a href={fromLeague ? '/register.html?next=league' : '/register.html'}>Register here</a>
            </p>
        </section>
    );
}
