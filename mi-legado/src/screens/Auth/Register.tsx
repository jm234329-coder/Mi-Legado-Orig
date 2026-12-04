import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import './auth.css';

export function Register() {
  const { session, initialized, loading, signUp, verifySignupCode, resendSignupCode } = useAuthStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<'form' | 'code'>('form');
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resendMsg, setResendMsg] = useState<string | null>(null);

  if (initialized && session) {
    return <Navigate to="/inicio" replace />;
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    const { error, confirmedImmediately } = await signUp(email, password, name.trim() || 'Guerrero');
    if (error) {
      setError(error === 'User already registered' ? 'Ya existe una cuenta con ese email.' : error);
      return;
    }
    // Si Supabase ya devolvió sesión activa, el <Navigate> de arriba te
    // manda adentro solo. Si no, pedimos el código de 6 dígitos acá mismo.
    if (!confirmedImmediately) setStep('code');
  };

  const submitCode = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setVerifying(true);
    const { error } = await verifySignupCode(email, code.trim());
    setVerifying(false);
    if (error) {
      setError('Código incorrecto o vencido. Revisá e intentá de nuevo.');
      return;
    }
    // Sesión activa → el <Navigate> de arriba redirige solo.
  };

  const resend = async () => {
    setResendMsg(null);
    const { error } = await resendSignupCode(email);
    setResendMsg(error ? 'No se pudo reenviar. Probá de nuevo en un minuto.' : 'Código reenviado — revisá tu correo.');
  };

  if (step === 'code') {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-card__logo">
            <div className="auth-card__title">MI LEGADO</div>
            <div className="auth-card__sub">Sistema de Evolución</div>
          </div>

          <div className="auth-card__heading">Confirmá tu cuenta</div>
          <div className="auth-card__desc">
            Te mandamos un código de 6 dígitos a <strong>{email}</strong>. Escribilo acá abajo para activar tu cuenta.
          </div>

          {error && <div className="auth-error">{error}</div>}

          <form onSubmit={submitCode}>
            <div className="auth-field">
              <label className="auth-field__label">CÓDIGO DE VERIFICACIÓN</label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                style={{ textAlign: 'center', fontSize: '1.25rem', letterSpacing: '0.4em' }}
              />
            </div>
            <button type="submit" className="btn btn--gold auth-submit" disabled={verifying || code.length !== 6}>
              {verifying ? 'VERIFICANDO...' : 'CONFIRMAR CUENTA'}
            </button>
          </form>

          <div className="auth-switch">
            ¿No te llegó nada? <a onClick={resend} style={{ cursor: 'pointer' }}>Reenviar código</a>
            {resendMsg && <div style={{ marginTop: 8 }}>{resendMsg}</div>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-card__logo">
          <div className="auth-card__title">MI LEGADO</div>
          <div className="auth-card__sub">Sistema de Evolución</div>
        </div>

        <div className="auth-card__heading">Crear cuenta</div>
        <div className="auth-card__desc">Empezá a construir tu legado hoy.</div>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={submit}>
          <div className="auth-field">
            <label className="auth-field__label">NOMBRE</label>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" />
          </div>
          <div className="auth-field">
            <label className="auth-field__label">EMAIL</label>
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@email.com" />
          </div>
          <div className="auth-field">
            <label className="auth-field__label">CONTRASEÑA</label>
            <input type="password" required autoComplete="new-password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" />
          </div>
          <button type="submit" className="btn btn--gold auth-submit" disabled={loading}>
            {loading ? 'CREANDO CUENTA...' : 'CREAR CUENTA'}
          </button>
        </form>

        <div className="auth-switch">
          ¿Ya tenés cuenta? <Link to="/login">Iniciá sesión</Link>
        </div>
      </div>
    </div>
  );
}
