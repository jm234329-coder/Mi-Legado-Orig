import { useEffect, useRef, useState } from 'react';
import { useBookReaderStore } from '../../store/useBookReaderStore';
import { useAuthStore } from '../../store/useAuthStore';
import { scopedKey } from '../../store/userScope';
import { useNotifications } from '../Notifications/NotificationsProvider';
import { Icon } from '../Icon/Icon';

declare global {
  interface Window {
    pdfjsLib: any;
  }
}

type Mode = 'claro' | 'sepia' | 'verde' | 'oscuro';

const FILTERS: Record<Mode, string> = {
  claro: '',
  sepia: 'sepia(55%) saturate(110%) brightness(1.05)',
  verde: 'hue-rotate(75deg) saturate(25%) brightness(1.08)',
  oscuro: 'invert(1) hue-rotate(180deg) brightness(0.82) contrast(1.05)',
};

function keyFor(prefix: string, title: string) {
  return prefix + btoa(encodeURIComponent(title)).replace(/=/g, '');
}

// El texto viene del PDF: se pinta como texto, nunca como HTML.
function Highlight({ text, query }: { text: string; query: string }) {
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!escaped) return <>{text}</>;
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return <>{parts.map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))}</>;
}

export function BookReader() {
  const { title, author, close } = useBookReaderStore();
  const notify = useNotifications();

  const pdfDocRef = useRef<any>(null);
  const renderingRef = useRef(false);
  const canvasLeftRef = useRef<HTMLCanvasElement>(null);
  const canvasRightRef = useRef<HTMLCanvasElement>(null);
  const searchQueryRef = useRef('');

  const userId = useAuthStore((s) => s.user?.id);
  const bookKey = scopedKey(keyFor('ml_pdf_', title), userId);
  const bmarkKey = scopedKey(keyFor('ml_bm_', title), userId);

  const [totalPages, setTotalPages] = useState(0);
  const [spread, setSpread] = useState(1);
  const [hasBook, setHasBook] = useState(false);
  const [scale, setScale] = useState(1.2);
  const [mode, setMode] = useState<Mode>('claro');
  const [brightness, setBrightness] = useState(100);
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [focusMode, setFocusMode] = useState(false);
  const [leftPanelOpen, setLeftPanelOpen] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [activePanel, setActivePanel] = useState<'font' | 'search'>('font');
  const [searchInput, setSearchInput] = useState('');
  const [searchResults, setSearchResults] = useState<{ page: number; ctx: string }[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [gotoInput, setGotoInput] = useState('');

  const applyCanvasFilter = (canvas: HTMLCanvasElement | null) => {
    if (!canvas) return;
    const base = FILTERS[mode] || '';
    canvas.style.filter = [base, `brightness(${brightness / 100})`].filter(Boolean).join(' ') || 'none';
  };

  const renderSpread = (curSpread: number, pdfDoc: any, total: number) => {
    if (!pdfDoc || renderingRef.current) return;
    renderingRef.current = true;

    const renderPage = (pageNum: number, canvas: HTMLCanvasElement | null) => {
      if (!canvas) return Promise.resolve();
      const ctx = canvas.getContext('2d')!;
      if (pageNum < 1 || pageNum > total) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvas.style.display = 'none';
        return Promise.resolve();
      }
      canvas.style.display = 'block';
      canvas.style.opacity = '0';

      return pdfDoc.getPage(pageNum).then((page: any) => {
        const container = canvas.parentElement;
        const pageEl = container?.closest('.br-page') as HTMLElement | null;
        const maxW = (container?.clientWidth ?? 400) - 8;
        const maxH = pageEl ? pageEl.clientHeight - 64 : 680;
        const vp0 = page.getViewport({ scale: 1 });
        const scByW = (maxW / vp0.width) * scale;
        const scByH = maxH / vp0.height;
        const sc = Math.min(scByW, scByH);
        const vp = page.getViewport({ scale: sc });

        canvas.width = vp.width;
        canvas.height = vp.height;

        return page.render({ canvasContext: ctx, viewport: vp }).promise.then(async () => {
          canvas.style.opacity = '1';
          applyCanvasFilter(canvas);
          if (searchQueryRef.current) {
            await highlightTextOnCanvas(page, canvas, vp, searchQueryRef.current);
          }
        });
      });
    };

    setTimeout(() => {
      Promise.all([
        renderPage(curSpread, canvasLeftRef.current),
        renderPage(curSpread + 1, canvasRightRef.current),
      ]).then(() => { renderingRef.current = false; }).catch(() => { renderingRef.current = false; });
    }, 220);
  };

  const highlightTextOnCanvas = async (page: any, canvas: HTMLCanvasElement, viewport: any, query: string) => {
    if (!query || query.trim().length < 2) return;
    const q = query.toLowerCase().trim();
    let textContent;
    try { textContent = await page.getTextContent(); } catch { return; }

    const ctx = canvas.getContext('2d')!;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';

    textContent.items.forEach((item: any) => {
      if (!item.str) return;
      const txt = item.str.toLowerCase();
      let idx = txt.indexOf(q);
      if (idx === -1) return;

      const ox = item.transform[4];
      const oy = item.transform[5];
      const pdfH = Math.abs(item.transform[3]);
      const [x0, y0] = window.pdfjsLib.Util.applyTransform([ox, oy], viewport.transform);
      const [x1, y1] = window.pdfjsLib.Util.applyTransform([ox + item.width, oy + pdfH], viewport.transform);
      const rx = Math.min(x0, x1);
      const ry = Math.min(y0, y1);
      const rw = Math.abs(x1 - x0);
      const rh = Math.abs(y1 - y0) * 1.15;
      const len = item.str.length || 1;

      while (idx !== -1) {
        const startFrac = idx / len;
        const spanFrac = Math.min(q.length, len - idx) / len;
        const hx = rx + startFrac * rw;
        const hw = spanFrac * rw;
        ctx.fillStyle = 'rgba(255, 214, 0, 0.45)';
        ctx.beginPath();
        ctx.roundRect(hx - 1, ry - 1, hw + 2, rh + 2, 3);
        ctx.fill();
        ctx.strokeStyle = 'rgba(200, 150, 0, 0.7)';
        ctx.lineWidth = 1;
        ctx.stroke();
        idx = txt.indexOf(q, idx + q.length);
      }
    });
    ctx.restore();
  };

  const loadFromDataUrl = (dataUrl: string) => {
    if (typeof window.pdfjsLib === 'undefined') {
      notify('warning', 'Lector', 'PDF.js no disponible. Recarga la página.');
      return;
    }
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const base64 = dataUrl.split(',')[1];
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

    window.pdfjsLib.getDocument({ data: bytes, isEvalSupported: false }).promise
      .then((pdf: any) => {
        pdfDocRef.current = pdf;
        setTotalPages(pdf.numPages);
        setSpread(1);
        renderSpread(1, pdf, pdf.numPages);
      })
      .catch(() => { notify('warning', 'Lector', 'Error al leer el PDF'); setHasBook(false); });
  };

  useEffect(() => {
    const saved = localStorage.getItem(bookKey);
    const savedBookmarks = JSON.parse(localStorage.getItem(bmarkKey) || '[]');
    setBookmarks(savedBookmarks);
    searchQueryRef.current = '';
    document.body.style.overflow = 'hidden';

    if (saved) {
      setHasBook(true);
      loadFromDataUrl(saved);
    } else {
      setHasBook(false);
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); goNext(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goPrev(); }
      if (e.key === 'Escape') close();
      if (e.key === 'b' || e.key === 'B') toggleBookmark();
      if (e.key === 'f' || e.key === 'F') setFocusMode((v) => !v);
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
      pdfDocRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title]);

  useEffect(() => {
    if (pdfDocRef.current) renderSpread(spread, pdfDocRef.current, totalPages);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spread, scale]);

  useEffect(() => {
    applyCanvasFilter(canvasLeftRef.current);
    applyCanvasFilter(canvasRightRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, brightness]);

  const goNext = () => {
    const pdfDoc = pdfDocRef.current;
    if (!pdfDoc) return;
    setSpread((s) => {
      if (s + 1 >= totalPages) return s;
      return Math.min(s + 2, totalPages - 1);
    });
  };
  const goPrev = () => {
    if (!pdfDocRef.current) return;
    setSpread((s) => (s <= 1 ? s : Math.max(s - 2, 1)));
  };
  const goToPage = (n: number) => {
    if (!pdfDocRef.current) return;
    const clamped = Math.max(1, Math.min(n, totalPages));
    setSpread(clamped % 2 === 0 ? clamped - 1 : clamped);
  };

  const toggleBookmark = () => {
    setBookmarks((prev) => {
      const idx = prev.indexOf(spread);
      const next = idx > -1 ? prev.filter((p) => p !== spread) : [...prev, spread].sort((a, b) => a - b);
      localStorage.setItem(bmarkKey, JSON.stringify(next));
      notify('check', idx > -1 ? 'Marcador eliminado' : 'Marcador guardado', `Página ${spread}`);
      return next;
    });
  };
  const removeBookmark = (page: number) => {
    setBookmarks((prev) => {
      const next = prev.filter((p) => p !== page);
      localStorage.setItem(bmarkKey, JSON.stringify(next));
      return next;
    });
  };

  const handleFileInput = (file: File | undefined) => {
    if (!file || file.type !== 'application/pdf') {
      notify('warning', 'Lector', 'Selecciona un archivo PDF válido');
      return;
    }
    if (file.size > 80 * 1024 * 1024) {
      notify('warning', 'Lector', 'El PDF supera los 80 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      try { localStorage.setItem(bookKey, dataUrl); } catch { /* quota exceeded */ }
      setHasBook(true);
      loadFromDataUrl(dataUrl);
      notify('check', 'Lector', `"${file.name}" cargado`);
    };
    reader.readAsDataURL(file);
  };

  const searchText = (query: string) => {
    setSearchInput(query);
    if (query !== searchQueryRef.current) searchQueryRef.current = '';
    if (!query || query.length < 2) { setSearchResults(null); return; }
    if (!pdfDocRef.current) { setSearchResults([]); return; }

    setSearching(true);
    const q = query.toLowerCase().trim();
    const hits: { page: number; ctx: string }[] = [];
    const total = totalPages;
    const pdfDoc = pdfDocRef.current;

    const searchPage = (n: number) => {
      if (n > total || hits.length >= 15) {
        setSearching(false);
        setSearchResults(hits);
        return;
      }
      pdfDoc.getPage(n).then((page: any) =>
        page.getTextContent().then((tc: any) => {
          const txt = tc.items.map((i: any) => i.str).join(' ');
          const idx = txt.toLowerCase().indexOf(q);
          if (idx > -1) {
            const start = Math.max(0, idx - 35);
            const end = Math.min(txt.length, idx + q.length + 55);
            const ctxStr = txt.substring(start, end).trim();
            hits.push({ page: n, ctx: (start > 0 ? '...' : '') + ctxStr + (end < txt.length ? '...' : '') });
          }
          searchPage(n + 1);
        })
      ).catch(() => searchPage(n + 1));
    };
    searchPage(1);
  };

  const goToPageWithHighlight = (page: number, query: string) => {
    searchQueryRef.current = query;
    goToPage(page);
    notify('check', 'Búsqueda', `"${query}" encontrado en pág. ${page}`);
  };

  const openPanel = (panel: 'font' | 'search') => {
    setActivePanel(panel);
    setRightPanelOpen(true);
    if (panel === 'search') setTimeout(() => document.getElementById('brSearchInput')?.focus(), 100);
  };

  const toggleFocus = () => {
    setFocusMode((v) => {
      const next = !v;
      if (next) notify('check', 'Modo Foco', 'Pulsa F o ≡ para volver a las herramientas');
      return next;
    });
  };

  const toggleLeftPanel = () => {
    if (focusMode) { toggleFocus(); return; }
    setLeftPanelOpen((v) => !v);
  };

  const rightPage = Math.min(spread + 1, totalPages);
  const pageInfo = totalPages === 0 ? '— / —' : rightPage < totalPages ? `PÁGINA ${spread}–${rightPage} DE ${totalPages}` : `PÁGINA ${spread} DE ${totalPages}`;
  const marked = bookmarks.includes(spread);

  return (
    <div className="br-overlay br-overlay--visible" aria-modal="true" role="dialog">
      <div className={'br br-mode-' + mode + (focusMode ? ' br-focus-mode' : '')} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        <div className="br-toolbar">
          <div className="br-toolbar__left">
            <button className="br-icon-btn" onClick={toggleLeftPanel} title="Menú">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></svg>
            </button>
            <span className="br-toolbar__brand">BIBLIOTECA</span>
          </div>
          <div className="br-toolbar__center">
            <div className="br-toolbar__title">{title}</div>
            <div className="br-toolbar__author">{author}</div>
          </div>
          <div className="br-toolbar__right">
            <button className="br-icon-btn" onClick={() => openPanel('search')} title="Buscar">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
            </button>
            <button className="br-icon-btn" onClick={toggleBookmark} title={marked ? 'Quitar marcador (B)' : 'Marcar página (B)'} style={{ color: marked ? 'var(--gold)' : undefined }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill={marked ? 'var(--gold)' : 'none'} stroke="currentColor" strokeWidth="1.8"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></svg>
            </button>
            <button className="br-icon-btn" onClick={() => openPanel('font')} title="Tipografía">
              <span style={{ fontFamily: 'serif', fontSize: 14, fontWeight: 700, lineHeight: 1 }}>Aa</span>
            </button>
            <label className="br-icon-btn br-icon-btn--upload" title="Cargar PDF">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
              <input type="file" accept="application/pdf" style={{ display: 'none' }} onChange={(e) => { handleFileInput(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            <button className="br-icon-btn br-icon-btn--close" onClick={close} title="Cerrar">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
            </button>
          </div>
        </div>

        <div className="br-main">
          <aside className={'br-left-panel' + (leftPanelOpen ? ' br-left-panel--open' : '')}>
            <div className="br-panel-section">
              <div className="br-panel-title">NAVEGACIÓN</div>
              <button className="br-left-item" onClick={() => goToPage(1)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>
                Inicio del libro
              </button>
              <button className="br-left-item" onClick={() => { if (bookmarks.length === 0) notify('warning', 'Marcadores', 'No tienes marcadores guardados'); else goToPage(bookmarks[bookmarks.length - 1]); }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></svg>
                Ir a marcador
              </button>
              <div className="br-panel-title" style={{ marginTop: 16 }}>IR A PÁGINA</div>
              <div className="br-goto-row">
                <input className="br-goto-input" type="number" min={1} placeholder="Nº pág." value={gotoInput} onChange={(e) => setGotoInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') goToPage(+gotoInput); }} />
                <button className="br-goto-btn" onClick={() => goToPage(+gotoInput)}>IR</button>
              </div>
            </div>

            <div className="br-panel-section">
              <div className="br-panel-title">MARCADORES</div>
              <div className="br-bookmarks-list">
                {bookmarks.length === 0 ? (
                  <div className="br-empty-note">Sin marcadores aún.</div>
                ) : (
                  bookmarks.map((p) => (
                    <div className="br-bookmark-item" onClick={() => goToPage(p)} key={p}>
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="var(--gold)" stroke="none"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></svg>
                      Página {p}
                      <button className="br-bm-remove" onClick={(e) => { e.stopPropagation(); removeBookmark(p); }}><Icon name="x" size={10} /></button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="br-panel-section">
              <div className="br-panel-title">LECTURA SIN DISTRACCIONES</div>
              <button className="br-left-item" onClick={toggleFocus}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" /></svg>
                <span>{focusMode ? 'Salir del modo foco' : 'Activar modo foco'}</span>
              </button>
            </div>
          </aside>

          <div className="br-spread-wrap">
            {!hasBook && (
              <div className="br-empty" style={{ display: 'flex' }}>
                <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" opacity=".3"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>
                <div className="br-empty__title">Sin PDF asociado</div>
                <div className="br-empty__desc">Carga un PDF para leer este libro dentro de la app. Se guardará automáticamente para futuras sesiones.</div>
                <label className="br-empty__btn">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
                  Seleccionar PDF
                  <input type="file" accept="application/pdf" style={{ display: 'none' }} onChange={(e) => { handleFileInput(e.target.files?.[0]); e.target.value = ''; }} />
                </label>
              </div>
            )}

            <div className="br-book" style={{ display: hasBook ? 'flex' : 'none' }}>
              <div className="br-book__shadow-l" />
              <div className="br-page br-page--left">
                <div className="br-page__inner"><canvas ref={canvasLeftRef} /></div>
                <div className="br-page__num">{spread}</div>
              </div>
              <div className="br-spine"><div className="br-spine__glow" /></div>
              <div className="br-page br-page--right">
                <div className="br-page__inner"><canvas ref={canvasRightRef} /></div>
                <div className="br-page__num">{rightPage < totalPages ? rightPage : ''}</div>
              </div>
              <div className="br-book__shadow-r" />
            </div>
          </div>

          <aside className={'br-right-panel' + (rightPanelOpen ? ' br-right-panel--open' : '')}>
            <div className={'br-rpanel-tab' + (activePanel !== 'font' ? ' br-rpanel-tab--hidden' : '')}>
              <div className="br-panel-title">PERSONALIZACIÓN</div>
              <div className="br-setting">
                <div className="br-setting__label">Tamaño de página</div>
                <div className="br-slider-row">
                  <span className="br-slider-icon">A</span>
                  <input type="range" className="br-slider" min={0.7} max={2.0} step={0.05} value={scale} onChange={(e) => setScale(+e.target.value)} />
                  <span className="br-slider-icon" style={{ fontSize: '1.1rem' }}>A</span>
                </div>
              </div>
              <div className="br-setting">
                <div className="br-setting__label">Modo de lectura</div>
                <div className="br-modes-grid">
                  {(['claro', 'sepia', 'verde', 'oscuro'] as Mode[]).map((m) => (
                    <button key={m} className={`br-mode-btn br-mode-btn--${m}` + (mode === m ? ' active' : '')} onClick={() => setMode(m)}>
                      <span className="br-mode-swatch" style={{ background: m === 'claro' ? '#fff' : m === 'sepia' ? '#f5eed8' : m === 'verde' ? '#eaf5ea' : '#1a1a2e', border: m === 'claro' ? '1px solid #ddd' : undefined }} />
                      {m.charAt(0).toUpperCase() + m.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="br-setting">
                <div className="br-setting__label">Brillo</div>
                <div className="br-slider-row">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5" /></svg>
                  <input type="range" className="br-slider" min={60} max={130} step={5} value={brightness} onChange={(e) => setBrightness(+e.target.value)} />
                  <span style={{ fontFamily: "'Fira Code',monospace", fontSize: '0.5rem', color: 'rgba(212,175,55,.7)', minWidth: 34, textAlign: 'right', letterSpacing: '0.05em' }}>{brightness}%</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5" /></svg>
                </div>
              </div>
            </div>

            <div className={'br-rpanel-tab' + (activePanel !== 'search' ? ' br-rpanel-tab--hidden' : '')}>
              <div className="br-panel-title">BÚSQUEDA</div>
              <div className="br-search-box">
                <input id="brSearchInput" type="text" className="br-search-input" placeholder="Buscar en el libro..." value={searchInput} onChange={(e) => searchText(e.target.value)} />
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
              </div>
              <div className="br-search-results">
                {searching ? (
                  <div className="br-searching"><div className="br-searching-dots"><span /><span /><span /></div>Buscando en {totalPages} páginas...</div>
                ) : searchResults === null ? (
                  <div className="br-empty-note">Escribe al menos 2 caracteres.</div>
                ) : !pdfDocRef.current ? (
                  <div className="br-empty-note">Carga un PDF primero.</div>
                ) : searchResults.length === 0 ? (
                  <div className="br-empty-note">Sin resultados para esta búsqueda.</div>
                ) : (
                  <>
                    <div className="br-search-count">{searchResults.length} resultado{searchResults.length > 1 ? 's' : ''} encontrado{searchResults.length > 1 ? 's' : ''}</div>
                    {searchResults.map((h, i) => (
                      <div className="br-search-hit" key={i} title={`Ir a página ${h.page}`} onClick={() => goToPageWithHighlight(h.page, searchInput)}>
                        <div className="br-hit-header">
                          <span className="br-hit-page">Página {h.page}</span>
                          <span className="br-hit-arrow"><Icon name="arrow-right" size={11} /></span>
                        </div>
                        <span className="br-hit-text"><Highlight text={h.ctx} query={searchInput} /></span>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>
          </aside>
        </div>

        <div className="br-footer">
          <button className="br-nav-btn" disabled={spread <= 1} onClick={goPrev}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6" /></svg>
            ANTERIOR
          </button>
          <div className="br-footer__center">
            <input type="range" className="br-page-slider" min={1} max={Math.max(totalPages, 2)} step={2} value={spread} onChange={(e) => goToPage(+e.target.value)} title="Desliza para navegar" />
            <div className="br-footer__info">{pageInfo}</div>
          </div>
          <button className="br-nav-btn br-nav-btn--next" disabled={spread + 1 >= totalPages} onClick={goNext}>
            SIGUIENTE
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>
          </button>
        </div>
      </div>
    </div>
  );
}
