import { useState } from 'react';
import { content } from '../../data/content';
import { useBookReaderStore } from '../../store/useBookReaderStore';
import { useAuthStore } from '../../store/useAuthStore';
import { scopedKey } from '../../store/userScope';

type Tab = 'all' | 'progress' | 'done' | 'fav';

function hasPDF(title: string, userId: string | undefined) {
  const key = 'ml_pdf_' + btoa(encodeURIComponent(title)).replace(/=/g, '');
  return !!localStorage.getItem(scopedKey(key, userId));
}

export function Biblioteca() {
  const [tab, setTab] = useState<Tab>('all');
  const open = useBookReaderStore((s) => s.open);
  const userId = useAuthStore((s) => s.user?.id);

  const books = content.books.filter((b) => {
    if (tab === 'progress') return b.status === 'EN PROGRESO';
    if (tab === 'done') return b.status === 'COMPLETADO';
    if (tab === 'fav') return !!b.fav;
    return true;
  });

  return (
    <>
      <div className="hero mb-lg">
        <div className="hero__phrase">REPOSITORIO DEL CONOCIMIENTO</div>
        <div className="hero__title">Biblioteca de <span>Sabiduría</span></div>
        <div className="hero__desc">Libros, audiolibros, resúmenes y artículos de crecimiento personal. Aprende a tu ritmo.</div>
      </div>

      <div className="tabs">
        <div className={'tab' + (tab === 'all' ? ' active' : '')} onClick={() => setTab('all')}>Todos</div>
        <div className={'tab' + (tab === 'progress' ? ' active' : '')} onClick={() => setTab('progress')}>En progreso</div>
        <div className={'tab' + (tab === 'done' ? ' active' : '')} onClick={() => setTab('done')}>Completados</div>
        <div className={'tab' + (tab === 'fav' ? ' active' : '')} onClick={() => setTab('fav')}>Favoritos</div>
      </div>

      <div className="bib-hint">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" style={{ flexShrink: 0 }}>
          <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        Haz clic en cualquier libro para abrirlo en el lector virtual. Puedes cargar su PDF para leer dentro de la app.
      </div>

      <div className="bib-grid">
        {books.length === 0 ? (
          <div style={{ gridColumn: '1/-1', textAlign: 'center', color: 'var(--text-secondary)', padding: 'var(--space-2xl)', fontSize: '0.875rem' }}>
            No hay libros en esta categoría.
          </div>
        ) : (
          books.map((b, i) => {
            const pdfReady = hasPDF(b.title, userId);
            return (
              <div
                className="bib-card"
                style={{ animationDelay: `${i * 60}ms` }}
                title={`Abrir "${b.title}" en el lector`}
                key={b.title}
                onClick={() => open(b.title, b.author)}
              >
                <div className="bib-card__status" style={{ color: b.statusColor }}>{b.status}</div>
                <div className="bib-card__title">{b.title}</div>
                <div className="bib-card__author">{b.author}</div>

                <div className="prog-bar mt-md"><div className={`prog-fill ${b.fill}`} style={{ width: `${b.pct}%` }} /></div>
                <div className="bib-card__label" style={{ color: b.pctColor }}>{b.pctLabel}</div>

                <div className="bib-card__footer">
                  <div className={'bib-card__pdf-badge' + (pdfReady ? ' bib-card__pdf-badge--has' : '')}>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                    </svg>
                    {pdfReady ? 'PDF listo' : 'Sin PDF'}
                  </div>
                  <div className="bib-card__open">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                    </svg>
                    Abrir lector
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
