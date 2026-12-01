import { useState } from 'react';
import { registerUser } from '../api.js';

export default function RegisterPage() {
  const fromLeague = new URLSearchParams(window.location.search).get('next') === 'league';
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister(event) {
    event.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await registerUser(username, email, password);
      window.location.href = fromLeague ? '/login.html?registered=true&next=league' : '/login.html?registered=true';
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
      <section className="results-section auth-section">
        <h1>Create Account</h1>
        <p>Register for an MLB Stats Central account.</p>

        <form className="auth-form" onSubmit={handleRegister}>
          <label>
            Username
            <input
                type="text"
                value={username}
                onChange={event => setUsername(event.target.value)}
                autoComplete="username"
                minLength={3}
                maxLength={50}
                required
            />
          </label>

          <label>
            Email
            <input
                type="email"
                value={email}
                onChange={event => setEmail(event.target.value)}
                autoComplete="email"
                maxLength={150}
                required
            />
          </label>

          <label>
            Password
            <input
                type="password"
                value={password}
                onChange={event => setPassword(event.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
            />
          </label>

          <label>
            Confirm Password
            <input
                type="password"
                value={confirmPassword}
                onChange={event => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                required
            />
          </label>

          {error && (
              <p className="error-message" role="alert">{error}</p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <p className="auth-link">
          Already have an account?{' '}
          <a href={fromLeague ? '/login.html?next=league' : '/login.html'}>Log in here</a>
        </p>
      </section>
  );
}
