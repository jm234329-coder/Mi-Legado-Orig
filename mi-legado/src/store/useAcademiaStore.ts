import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { content } from '../data/content';
import type { AcademiaLevel, Course } from '../data/types';

interface AcademiaState {
  unlockedLevels: string[];
  completedLessons: string[];
  completedCourses: string[];
  completedLevels: string[];
  earnedXP: number;

  isLevelUnlocked: (levelId: string) => boolean;
  isLevelCompleted: (levelId: string) => boolean;
  isCourseCompleted: (courseId: string) => boolean;
  isLessonCompleted: (lessonId: string) => boolean;
  levelProgress: (level: AcademiaLevel) => number;
  courseProgress: (course: Course) => number;
  completeLesson: (levelId: string, courseId: string, lessonId: string) => {
    courseCompleted: Course | null;
    levelCompleted: AcademiaLevel | null;
    nextLevelUnlocked: AcademiaLevel | null;
  };
}

export const academiaInitialState = {
  unlockedLevels: ['psicologia'],
  completedLessons: [] as string[],
  completedCourses: [] as string[],
  completedLevels: [] as string[],
  earnedXP: 0,
};

export const useAcademiaStore = create<AcademiaState>()(
  persist(
    (set, get) => ({
      ...academiaInitialState,

      isLevelUnlocked: (levelId) => get().unlockedLevels.includes(levelId),
      isLevelCompleted: (levelId) => get().completedLevels.includes(levelId),
      isCourseCompleted: (courseId) => get().completedCourses.includes(courseId),
      isLessonCompleted: (lessonId) => get().completedLessons.includes(lessonId),

      levelProgress: (level) => {
        const total = level.courses.reduce((s, c) => s + c.lessons.length, 0);
        const done = level.courses.reduce(
          (s, c) => s + c.lessons.filter((l) => get().isLessonCompleted(l.id)).length,
          0
        );
        return total === 0 ? 0 : Math.round((done / total) * 100);
      },

      courseProgress: (course) => {
        const done = course.lessons.filter((l) => get().isLessonCompleted(l.id)).length;
        return course.lessons.length === 0 ? 0 : Math.round((done / course.lessons.length) * 100);
      },

      completeLesson: (levelId, courseId, lessonId) => {
        if (get().isLessonCompleted(lessonId)) {
          return { courseCompleted: null, levelCompleted: null, nextLevelUnlocked: null };
        }

        set((s) => ({
          completedLessons: [...s.completedLessons, lessonId],
          earnedXP: s.earnedXP + 50,
        }));

        const level = content.academiaLevels.find((l) => l.id === levelId) ?? null;
        const course = level?.courses.find((c) => c.id === courseId) ?? null;

        let courseCompleted: Course | null = null;
        let levelCompleted: AcademiaLevel | null = null;
        let nextLevelUnlocked: AcademiaLevel | null = null;

        if (course && course.lessons.every((l) => get().isLessonCompleted(l.id))) {
          if (!get().isCourseCompleted(course.id)) {
            set((s) => ({
              completedCourses: [...s.completedCourses, course.id],
              earnedXP: s.earnedXP + course.xp,
            }));
            courseCompleted = course;

            if (level && level.courses.every((c) => get().isCourseCompleted(c.id))) {
              if (!get().isLevelCompleted(levelId)) {
                set((s) => ({ completedLevels: [...s.completedLevels, levelId] }));
                levelCompleted = level;

                const levels = content.academiaLevels;
                const idx = levels.findIndex((l) => l.id === levelId);
                if (idx < levels.length - 1) {
                  const next = levels[idx + 1];
                  if (!get().isLevelUnlocked(next.id)) {
                    set((s) => ({ unlockedLevels: [...s.unlockedLevels, next.id] }));
                    nextLevelUnlocked = next;
                  }
                }
              }
            }
          }
        }

        return { courseCompleted, levelCompleted, nextLevelUnlocked };
      },
    }),
    { name: 'ml_acad_v2' }
  )
);
