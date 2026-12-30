import { apiFetch } from "@/lib/api";

export interface Level {
  id: string;
  name: string;
  sortOrder: number;
  books: string | null;
  goals: string | null;
}

export interface Assessment {
  id: string;
  levelId: string;
  levelName: string;
  takenOn: string;
  score: number;
  passed: boolean;
  remarks: string | null;
}

export interface StudentProgress {
  childId: string;
  childName: string;
  courseId: string;
  courseName: string;
  currentLevelId: string | null;
  levels: Level[];
  assessments: Assessment[];
}

export interface CourseCurriculum {
  levels: Level[];
  students: StudentProgress[];
}

export const listCurriculumCourses = () => apiFetch<{ id: string; name: string }[]>("/api/curriculum/courses");
export const getCourseCurriculum = (courseId: string) => apiFetch<CourseCurriculum>(`/api/curriculum/courses/${courseId}`);
export const saveLevel = (courseId: string, level: Omit<Level, "id">, levelId?: string) =>
  apiFetch<void>(`/api/curriculum/courses/${courseId}/levels${levelId ? `/${levelId}` : ""}`, { method: levelId ? "PUT" : "POST", body: JSON.stringify(level) });
export const deleteLevel = (levelId: string) => apiFetch<void>(`/api/curriculum/levels/${levelId}`, { method: "DELETE" });
export const recordAssessment = (input: { childId: string; levelId: string; takenOn: string; score: number; passed: boolean; remarks: string }) =>
  apiFetch<void>("/api/curriculum/assessments", { method: "POST", body: JSON.stringify(input) });
export const getChildrenProgress = () => apiFetch<StudentProgress[]>("/api/parent-portal/progress");
