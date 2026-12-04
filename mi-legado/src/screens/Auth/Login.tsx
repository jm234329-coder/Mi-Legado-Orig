import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import './auth.css';

export function Login() {
  const { session, initialized, loading, signIn } = useAuthStore();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (initialized && session) {
    const from = (location.state as { from?: string })?.from || '/inicio';
    return <Navigate to={from} replace />;
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const { error } = await signIn(email, password);
    if (error) setError(error === 'Invalid login credentials' ? 'Email o contraseña incorrectos.' : error);
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-card__logo">
          <div className="auth-card__title">MI LEGADO</div>
          <div className="auth-card__sub">Sistema de Evolución</div>
        </div>

        <div className="auth-card__heading">Iniciar sesión</div>
        <div className="auth-card__desc">Continuá tu evolución donde la dejaste.</div>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={submit}>
          <div className="auth-field">
            <label className="auth-field__label">EMAIL</label>
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@email.com" />
          </div>
          <div className="auth-field">
            <label className="auth-field__label">CONTRASEÑA</label>
            <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </div>
          <button type="submit" className="btn btn--gold auth-submit" disabled={loading}>
            {loading ? 'INGRESANDO...' : 'INGRESAR'}
          </button>
        </form>

        <div className="auth-switch">
          ¿No tenés cuenta? <Link to="/registro">Creá una</Link>
        </div>
      </div>
    </div>
  );
}
