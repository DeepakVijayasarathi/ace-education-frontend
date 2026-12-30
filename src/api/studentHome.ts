import { apiFetch } from "@/lib/api";

export interface StudentStars {
  stars: number;
  badges: string[];
}

export const getStudentStars = (childId: string) => apiFetch<StudentStars>(`/api/student-home/${childId}/stars`);
