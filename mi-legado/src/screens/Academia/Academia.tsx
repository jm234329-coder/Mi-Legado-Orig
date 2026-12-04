import { useState } from 'react';
import { content } from '../../data/content';
import { useAcademiaStore } from '../../store/useAcademiaStore';
import { useNotifications } from '../../components/Notifications/NotificationsProvider';
import type { AcademiaLevel, Course } from '../../data/types';
import { Icon } from '../../components/Icon/Icon';

type View = 'levels' | 'courses' | 'lesson';

export function Academia() {
  const [view, setView] = useState<View>('levels');
  const [selectedLevelId, setSelectedLevelId] = useState<string | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [lessonIdx, setLessonIdx] = useState(0);
  const [levelCompleteOverlay, setLevelCompleteOverlay] = useState<AcademiaLevel | null>(null);

  const isLevelUnlocked = useAcademiaStore((s) => s.isLevelUnlocked);
  const isLevelCompleted = useAcademiaStore((s) => s.isLevelCompleted);
  const isCourseCompleted = useAcademiaStore((s) => s.isCourseCompleted);
  const isLessonCompleted = useAcademiaStore((s) => s.isLessonCompleted);
  const levelProgress = useAcademiaStore((s) => s.levelProgress);
  const courseProgress = useAcademiaStore((s) => s.courseProgress);
  const completeLesson = useAcademiaStore((s) => s.completeLesson);
  const earnedXP = useAcademiaStore((s) => s.earnedXP);
  const completedLevels = useAcademiaStore((s) => s.completedLevels);
  const notify = useNotifications();

  const openLevel = (levelId: string) => {
    if (!isLevelUnlocked(levelId)) {
      const level = content.academiaLevels.find((l) => l.id === levelId);
      notify('lock', 'Bloqueado', `Completa el nivel anterior para desbloquear ${level?.label}`);
      return;
    }
    setSelectedLevelId(levelId);
    setView('courses');
  };

  const openCourse = (levelId: string, courseId: string, locked: boolean) => {
    if (locked) {
      notify('lock', 'Bloqueado', 'Completa el curso anterior primero');
      return;
    }
    const course = content.academiaLevels.find((l) => l.id === levelId)?.courses.find((c) => c.id === courseId);
    if (!course) return;
    setSelectedLevelId(levelId);
    setSelectedCourseId(courseId);
    const firstPending = course.lessons.findIndex((l) => !isLessonCompleted(l.id));
    setLessonIdx(firstPending === -1 ? 0 : firstPending);
    setView('lesson');
  };

  const handleCompleteLesson = (levelId: string, courseId: string, lessonId: string) => {
    const result = completeLesson(levelId, courseId, lessonId);
    notify('check', '+50 XP', 'Lección completada');
    if (result.courseCompleted) {
      setTimeout(() => notify('trophy', `+${result.courseCompleted!.xp} XP`, `Curso completado: ${result.courseCompleted!.name}`), 800);
    }
    if (result.nextLevelUnlocked) {
      setTimeout(() => notify('unlock', 'Nivel Desbloqueado', `${result.nextLevelUnlocked!.label} — Nivel ${result.nextLevelUnlocked!.level}`), 1600);
    }
    if (result.levelCompleted) {
      setTimeout(() => setLevelCompleteOverlay(result.levelCompleted), 1200);
    }
  };

  if (view === 'lesson' && selectedLevelId && selectedCourseId) {
    const level = content.academiaLevels.find((l) => l.id === selectedLevelId);
    const course = level?.courses.find((c) => c.id === selectedCourseId);
    if (level && course) {
      return (
        <LessonView
          level={level}
          course={course}
          lessonIdx={lessonIdx}
          setLessonIdx={setLessonIdx}
          isLessonCompleted={isLessonCompleted}
          courseProgress={courseProgress}
          onBack={() => setView('courses')}
          onComplete={handleCompleteLesson}
        />
      );
    }
  }

  if (view === 'courses' && selectedLevelId) {
    const level = content.academiaLevels.find((l) => l.id === selectedLevelId);
    if (level) {
      return (
        <CoursesView
          level={level}
          levelProgress={levelProgress}
          courseProgress={courseProgress}
          isCourseCompleted={isCourseCompleted}
          isLessonCompleted={isLessonCompleted}
          onBack={() => setView('levels')}
          onOpenCourse={openCourse}
        />
      );
    }
  }

  return (
    <>
      <LevelsView
        earnedXP={earnedXP}
        completedLevelsCount={completedLevels.length}
        isLevelUnlocked={isLevelUnlocked}
        isLevelCompleted={isLevelCompleted}
        levelProgress={levelProgress}
        onOpenLevel={openLevel}
      />
      {levelCompleteOverlay && (
        <div className="acad-complete-overlay acad-complete-overlay--in">
          <div className="acad-complete-card">
            <div className="acad-complete-icon"><Icon name={levelCompleteOverlay.icon} size={40} /></div>
            <div className="acad-complete-badge">NIVEL {levelCompleteOverlay.level} COMPLETADO</div>
            <div className="acad-complete-name">{levelCompleteOverlay.label}</div>
            <div className="acad-complete-xp">+{levelCompleteOverlay.xpTotal} XP Total</div>
            <button className="acad-complete-btn" onClick={() => { setLevelCompleteOverlay(null); setView('levels'); }}>
              Ver Todos los Niveles
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function LevelsView({ earnedXP, completedLevelsCount, isLevelUnlocked, isLevelCompleted, levelProgress, onOpenLevel }: {
  earnedXP: number;
  completedLevelsCount: number;
  isLevelUnlocked: (id: string) => boolean;
  isLevelCompleted: (id: string) => boolean;
  levelProgress: (level: AcademiaLevel) => number;
  onOpenLevel: (id: string) => void;
}) {
  const levels = content.academiaLevels;
  const lvlTotal = levels.length;
  const ringPct = Math.round((completedLevelsCount / lvlTotal) * 100);

  return (
    <>
      <div className="acad-hero">
        <div className="acad-hero__left">
          <div className="acad-hero__tag"><Icon name="graduation-cap" size={13} /> CENTRO EDUCATIVO DE ÉLITE</div>
          <h1 className="acad-hero__title">Academia de <span>Mentalidad</span></h1>
          <p className="acad-hero__desc">Domina los 8 niveles en orden. Cada nivel desbloquea el siguiente.</p>
          <div className="acad-hero__stats">
            <div className="acad-stat"><span className="acad-stat__val">{completedLevelsCount}</span><span className="acad-stat__lbl">/ {lvlTotal} Niveles</span></div>
            <div className="acad-stat__sep" />
            <div className="acad-stat"><span className="acad-stat__val acad-stat__val--gold">{earnedXP.toLocaleString()}</span><span className="acad-stat__lbl">XP Ganado</span></div>
          </div>
        </div>
        <div className="acad-hero__right">
          <div className="acad-overall-ring">
            <svg viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="6" />
              <circle cx="40" cy="40" r="34" fill="none" stroke="var(--gold)" strokeWidth="6" strokeDasharray={`${Math.round(213.6 * completedLevelsCount / lvlTotal)} 213.6`} strokeLinecap="round" transform="rotate(-90 40 40)" />
            </svg>
            <div className="acad-overall-ring__label">{ringPct}%</div>
          </div>
        </div>
      </div>

      <div className="acad-levels-grid">
        {levels.map((level) => {
          const unlocked = isLevelUnlocked(level.id);
          const completed = isLevelCompleted(level.id);
          const pct = levelProgress(level);
          const courses = level.courses.length;
          const lessons = level.courses.reduce((s, c) => s + c.lessons.length, 0);
          const stateClass = completed ? 'acad-lcard--done' : unlocked ? 'acad-lcard--active' : 'acad-lcard--locked';

          return (
            <div
              className={`acad-lcard ${stateClass}`}
              key={level.id}
              onClick={() => onOpenLevel(level.id)}
              style={{ '--lc': level.color, '--lg': level.gradient } as React.CSSProperties}
            >
              <div className="acad-lcard__glow" />
              <div className="acad-lcard__num">NIVEL {level.level}</div>
              <div className="acad-lcard__icon"><Icon name={completed ? 'check-circle' : unlocked ? level.icon : 'lock'} size={26} /></div>
              <div className="acad-lcard__label">{level.label}</div>
              <div className="acad-lcard__tagline">{level.tagline}</div>
              <div className="acad-lcard__meta">{courses} cursos · {lessons} lecciones · {level.xpTotal} XP</div>
              <div className="acad-lcard__progbar"><div className="acad-lcard__progfill" style={{ width: `${pct}%` }} /></div>
              <div className="acad-lcard__pct">{completed ? <><Icon name="check" size={11} /> Completado</> : unlocked ? `${pct}%` : 'Bloqueado'}</div>
              {!unlocked && <div className="acad-lcard__lock-overlay" />}
            </div>
          );
        })}
      </div>
    </>
  );
}

function CoursesView({ level, levelProgress, courseProgress, isCourseCompleted, isLessonCompleted, onBack, onOpenCourse }: {
  level: AcademiaLevel;
  levelProgress: (level: AcademiaLevel) => number;
  courseProgress: (course: Course) => number;
  isCourseCompleted: (id: string) => boolean;
  isLessonCompleted: (id: string) => boolean;
  onBack: () => void;
  onOpenCourse: (levelId: string, courseId: string, locked: boolean) => void;
}) {
  const pct = levelProgress(level);

  return (
    <>
      <div className="acad-breadcrumb">
        <button className="acad-back-btn" onClick={onBack}><Icon name="arrow-left" size={13} /> Mapa de Niveles</button>
        <span className="acad-breadcrumb__sep">›</span>
        <span className="acad-breadcrumb__cur"><Icon name={level.icon} size={13} /> {level.label}</span>
      </div>

      <div className="acad-level-header" style={{ '--lg': level.gradient } as React.CSSProperties}>
        <div className="acad-level-header__left">
          <div className="acad-level-header__num">NIVEL {level.level}</div>
          <div className="acad-level-header__name">{level.label}</div>
          <div className="acad-level-header__tagline">{level.tagline}</div>
          <div className="acad-level-header__desc">{level.desc}</div>
        </div>
        <div className="acad-level-header__right">
          <div className="acad-level-header__pct">{pct}%</div>
          <div className="acad-level-header__xp">{level.xpTotal} XP</div>
        </div>
      </div>

      <div className="acad-courses-grid">
        {level.courses.map((course, ci) => {
          const cpct = courseProgress(course);
          const completed = isCourseCompleted(course.id);
          const prevCompleted = ci === 0 || isCourseCompleted(level.courses[ci - 1].id);
          const locked = !prevCompleted;

          return (
            <div
              className={`acad-ccard ${completed ? 'acad-ccard--done' : locked ? 'acad-ccard--locked' : 'acad-ccard--open'}`}
              key={course.id}
              onClick={() => onOpenCourse(level.id, course.id, locked)}
              style={{ '--lc': level.color } as React.CSSProperties}
            >
              <div className="acad-ccard__top">
                <div className="acad-ccard__icon"><Icon name={locked ? 'lock' : course.icon} size={20} /></div>
                <div className="acad-ccard__info">
                  <div className="acad-ccard__name">{course.name}</div>
                  <div className="acad-ccard__meta">{course.lessons.length} lecciones · {course.duration} · {course.xp} XP</div>
                </div>
                {completed && <div className="acad-ccard__check"><Icon name="check" size={12} /></div>}
              </div>
              <div className="acad-ccard__desc">{course.desc}</div>
              <div className="acad-ccard__lessons">
                {course.lessons.map((l, li) => (
                  <div className={'acad-ccard__lesson' + (isLessonCompleted(l.id) ? ' acad-ccard__lesson--done' : '')} key={l.id}>
                    <span className="acad-ccard__lesson-num">{isLessonCompleted(l.id) ? <Icon name="check" size={11} /> : li + 1}</span>
                    <span className="acad-ccard__lesson-title">{l.title}</span>
                  </div>
                ))}
              </div>
              <div className="acad-ccard__bar"><div className="acad-ccard__barfill" style={{ width: `${cpct}%` }} /></div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function LessonView({ level, course, lessonIdx, setLessonIdx, isLessonCompleted, courseProgress, onBack, onComplete }: {
  level: AcademiaLevel;
  course: Course;
  lessonIdx: number;
  setLessonIdx: (i: number) => void;
  isLessonCompleted: (id: string) => boolean;
  courseProgress: (course: Course) => number;
  onBack: () => void;
  onComplete: (levelId: string, courseId: string, lessonId: string) => void;
}) {
  const lesson = course.lessons[lessonIdx];
  const total = course.lessons.length;
  const isLast = lessonIdx === total - 1;
  const isDone = isLessonCompleted(lesson.id);
  const lessonPct = Math.round(((lessonIdx + 1) / total) * 100);

  return (
    <>
      <div className="acad-breadcrumb">
        <button className="acad-back-btn" onClick={onBack}><Icon name="arrow-left" size={13} /> <Icon name={level.icon} size={13} /> {level.label}</button>
        <span className="acad-breadcrumb__sep">›</span>
        <span className="acad-breadcrumb__cur">{course.name}</span>
      </div>

      <div className="acad-lesson-wrap">
        <div className="acad-lesson-sidebar">
          <div className="acad-lesson-sidebar__title"><Icon name={course.icon} size={14} /> {course.name}</div>
          {course.lessons.map((l, i) => (
            <div
              key={l.id}
              className={'acad-lesson-sidebar__item' + (i === lessonIdx ? ' acad-lesson-sidebar__item--active' : '') + (isLessonCompleted(l.id) ? ' acad-lesson-sidebar__item--done' : '')}
              onClick={() => setLessonIdx(i)}
              style={{ '--lc': level.color } as React.CSSProperties}
            >
              <span className="acad-lesson-sidebar__check">{isLessonCompleted(l.id) ? <Icon name="check" size={11} /> : i + 1}</span>
              <span className="acad-lesson-sidebar__name">{l.title}</span>
            </div>
          ))}
          <div className="acad-lesson-sidebar__prog">
            <div className="acad-lesson-sidebar__progbar">
              <div className="acad-lesson-sidebar__progfill" style={{ width: `${courseProgress(course)}%`, background: level.color }} />
            </div>
            <span>{courseProgress(course)}% completado</span>
          </div>
        </div>

        <div className="acad-lesson-main">
          <div className="acad-lesson-header" style={{ '--lc': level.color } as React.CSSProperties}>
            <div className="acad-lesson-header__tag"><Icon name={level.icon} size={12} /> {level.label} · Lección {lessonIdx + 1} de {total}</div>
            <h2 className="acad-lesson-header__title">{lesson.title}</h2>
            <div className="acad-lesson-header__prog">
              <div className="acad-lesson-header__progbar"><div className="acad-lesson-header__progfill" style={{ width: `${lessonPct}%` }} /></div>
            </div>
          </div>

          <div className="acad-lesson-content" dangerouslySetInnerHTML={{ __html: lesson.content }} />

          <div className="acad-lesson-actions">
            <button className="acad-btn acad-btn--ghost" disabled={lessonIdx === 0} onClick={() => setLessonIdx(lessonIdx - 1)}>
              <Icon name="arrow-left" size={13} /> Anterior
            </button>

            {isDone ? (
              <div className="acad-lesson-done-badge"><Icon name="check" size={12} /> Lección completada</div>
            ) : (
              <button className="acad-btn acad-btn--primary" style={{ '--lc': level.color } as React.CSSProperties} onClick={() => onComplete(level.id, course.id, lesson.id)}>
                Marcar como completada +50 XP
              </button>
            )}

            {!isLast ? (
              <button className="acad-btn acad-btn--ghost" onClick={() => setLessonIdx(lessonIdx + 1)}>Siguiente <Icon name="arrow-right" size={13} /></button>
            ) : (
              <button className="acad-btn acad-btn--ghost" onClick={onBack}>Ver Cursos <Icon name="arrow-right" size={13} /></button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
