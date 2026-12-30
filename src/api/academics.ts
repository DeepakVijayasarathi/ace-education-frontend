import { apiFetch, downloadFile } from "@/lib/api";

export interface AcademicBatch {
  id: string;
  name: string;
  courseId: string;
  courseName: string;
}

export interface Student {
  childId: string;
  name: string;
}

export interface GradeBand {
  minPercent: number;
  grade: string;
}

export interface Exam {
  id: string;
  batchId: string;
  title: string;
  scheduledOn: string;
  startTime: string | null;
  maxMarks: number;
  syllabus: string | null;
  published: boolean;
  markedCount: number;
}

export interface ExamInput {
  batchId: string;
  title: string;
  scheduledOn: string;
  startTime: string | null;
  maxMarks: number;
  syllabus: string;
}

export interface MarkRow {
  childId: string;
  name: string;
  marks: number | null;
  absent: boolean;
  remarks: string | null;
}

export interface RankRow {
  rank: number;
  childId: string;
  name: string;
  total: number;
  maxTotal: number;
  percent: number;
  grade: string;
}

export interface ReportCard {
  childId: string;
  childName: string;
  batchId: string;
  batchName: string;
  courseName: string;
  rows: {
    examId: string;
    title: string;
    scheduledOn: string;
    maxMarks: number;
    marks: number | null;
    absent: boolean;
    grade: string;
    remarks: string | null;
  }[];
  total: number;
  maxTotal: number;
  percent: number;
  grade: string;
  rank: number;
  rankOutOf: number;
}

export interface Certificate {
  id: string;
  childId: string;
  childName: string;
  courseName: string;
  title: string;
  issuedOn: string;
  code: string;
  revoked: boolean;
}

export interface ChildResults {
  childId: string;
  childName: string;
  reportCards: ReportCard[];
  upcoming: { id: string; title: string; courseName: string; scheduledOn: string; startTime: string | null; maxMarks: number; syllabus: string | null }[];
  certificates: Certificate[];
}

export interface CertificateCheck {
  studentName: string;
  title: string;
  courseName: string;
  issuedOn: string;
  revoked: boolean;
}

export interface LessonPlan {
  id: string;
  batchId: string;
  batchName: string;
  teacherName: string;
  classSessionId: string | null;
  levelId: string | null;
  levelName: string | null;
  lessonDate: string;
  title: string;
  objectives: string | null;
  activities: string | null;
  materials: string | null;
  homework: string | null;
}

export interface LessonPlanInput {
  batchId: string;
  classSessionId: string | null;
  levelId: string | null;
  lessonDate: string;
  title: string;
  objectives: string;
  activities: string;
  materials: string;
  homework: string;
}

export interface LessonOptions {
  sessions: { id: string; startAtUtc: string }[];
  levels: { id: string; name: string }[];
}

const send = <T = void>(path: string, method: string, body?: unknown) =>
  apiFetch<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });

export const listAcademicBatches = () => apiFetch<AcademicBatch[]>("/api/assessments/batches");
export const listBatchStudents = (batchId: string) => apiFetch<Student[]>(`/api/assessments/batches/${batchId}/students`);
export const getGradeBands = () => apiFetch<GradeBand[]>("/api/assessments/grades");
export const saveGradeBands = (bands: GradeBand[]) => send("/api/assessments/grades", "PUT", bands);
export const listExams = (batchId: string) => apiFetch<Exam[]>(`/api/assessments/batches/${batchId}/exams`);
export const saveExam = (input: ExamInput, examId?: string) =>
  send(`/api/assessments/exams${examId ? `/${examId}` : ""}`, examId ? "PUT" : "POST", input);
export const deleteExam = (examId: string) => send(`/api/assessments/exams/${examId}`, "DELETE");
export const publishExam = (examId: string, published: boolean) =>
  send(`/api/assessments/exams/${examId}/publish?published=${published}`, "POST");
export const getMarks = (examId: string) => apiFetch<MarkRow[]>(`/api/assessments/exams/${examId}/marks`);
export const saveMarks = (examId: string, marks: Omit<MarkRow, "name">[]) =>
  send(`/api/assessments/exams/${examId}/marks`, "PUT", marks);
export const getRankList = (batchId: string) => apiFetch<RankRow[]>(`/api/assessments/batches/${batchId}/ranks`);

export const getChildResults = (childId: string) => apiFetch<ChildResults>(`/api/results/children/${childId}`);
export const downloadReportCard = (card: ReportCard) =>
  downloadFile(`/api/results/children/${card.childId}/batches/${card.batchId}/report-card.pdf`, "report-card.pdf");

export const listCertificates = () => apiFetch<Certificate[]>("/api/certificates");
export const issueCertificate = (input: { childId: string; batchId: string; title: string; issuedOn: string }) =>
  send<Certificate>("/api/certificates", "POST", input);
export const revokeCertificate = (id: string) => send(`/api/certificates/${id}/revoke`, "POST");
export const downloadCertificate = (c: Certificate) => downloadFile(`/api/certificates/${c.id}/pdf`, `certificate-${c.code}.pdf`);
export const verifyCertificate = (code: string) => apiFetch<CertificateCheck>(`/api/certificates/verify/${encodeURIComponent(code)}`);

export const listLessonPlans = (batchId: string) => apiFetch<LessonPlan[]>(`/api/lesson-plans/batches/${batchId}`);
export const getLessonOptions = (batchId: string) => apiFetch<LessonOptions>(`/api/lesson-plans/batches/${batchId}/options`);
export const saveLessonPlan = (input: LessonPlanInput, planId?: string) =>
  send(`/api/lesson-plans${planId ? `/${planId}` : ""}`, planId ? "PUT" : "POST", input);
export const deleteLessonPlan = (planId: string) => send(`/api/lesson-plans/${planId}`, "DELETE");
