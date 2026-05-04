import type { Principal } from "@icp-sdk/core/principal";

export type { Principal };

export enum UserRole {
  HOD = "HOD",
  ClassTeacher = "ClassTeacher",
  SubjectTeacher = "SubjectTeacher",
  Student = "Student",
}

export enum MidType {
  Mid1 = "Mid1",
  Mid2 = "Mid2",
}

export enum SubmissionStatus {
  Draft = "Draft",
  Submitted = "Submitted",
  Approved = "Approved",
  Rejected = "Rejected",
}

export type DepartmentId = bigint;
export type SubjectId = bigint;
export type StudentId = bigint;
export type FacultyId = bigint;
export type Timestamp = bigint;

export interface Department {
  id: DepartmentId;
  code: string;
  name: string;
}

export interface Subject {
  id: SubjectId;
  code: string;
  name: string;
  maxMarks: bigint;
  departmentId: DepartmentId;
}

export interface Student {
  id: StudentId;
  userId: Principal;
  name: string;
  rollNumber: string;
  section: string;
  semester: bigint;
  departmentId: DepartmentId;
}

export interface Faculty {
  id: FacultyId;
  name: string;
  email: string;
  employeeId: string;
  department: string;
  role: string;
  phone: string;
  createdAt: bigint;
}

export interface FacultyInput {
  name: string;
  email: string;
  employeeId: string;
  department: string;
  role: string;
  phone: string;
}

export interface QuestionMarks {
  q1a: bigint;
  q1b: bigint;
  q2a: bigint;
  q2b: bigint;
  q3a: bigint;
  q3b: bigint;
}

export interface DescriptiveMarks {
  des30: bigint;
  des15: bigint;
  sha10: bigint;
  asg5: bigint;
}

export interface MarksEntry {
  studentId: StudentId;
  subjectId: SubjectId;
  midType: MidType;
  questionMarks: QuestionMarks;
  descriptiveMarks: DescriptiveMarks;
  totalMarks: bigint;
  submissionStatus: SubmissionStatus;
  submittedBy: Principal;
  approvedBy?: Principal;
  rejectionReason?: string;
  lockedAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface MarksEntryInput {
  studentId: StudentId;
  subjectId: SubjectId;
  midType: MidType;
  questionMarks: QuestionMarks;
  descriptiveMarks: DescriptiveMarks;
}

export interface FinalMarks {
  studentId: StudentId;
  subjectId: SubjectId;
  mid1Total: bigint;
  mid2Total: bigint;
  finalMark: bigint;
}

export interface SubmissionSummary {
  subjectId: SubjectId;
  subjectName: string;
  section: string;
  midType: MidType;
  totalStudents: bigint;
  submittedBy: Principal;
  submittedAt: Timestamp;
}

export interface StudentMarksView {
  subjectId: SubjectId;
  subjectName: string;
  mid1?: MarksEntry;
  mid2?: MarksEntry;
  finalMarks?: FinalMarks;
}

export interface ClassReportEntry {
  student: Student;
  mid1Entry?: MarksEntry;
  mid2Entry?: MarksEntry;
  finalMarks?: FinalMarks;
}

export interface ClassReport {
  subject: Subject;
  section: string;
  entries: ClassReportEntry[];
  passCount: bigint;
  failCount: bigint;
  averageMark: bigint;
}

export interface AnalyticsSummary {
  totalStudents: bigint;
  totalSubjects: bigint;
  totalDepartments: bigint;
  pendingApprovals: bigint;
  approvedSubmissions: bigint;
  overallPassRate: bigint;
}

export interface UserProfile {
  principal: Principal;
  username: string;
  name: string;
  role: UserRole;
  departmentId?: DepartmentId;
}

export interface StudentInput {
  userId: Principal;
  name: string;
  rollNumber: string;
  section: string;
  semester: bigint;
  departmentId: DepartmentId;
}

export interface SubjectInput {
  code: string;
  name: string;
  maxMarks: bigint;
  departmentId: DepartmentId;
}

export type ResultOk<T> = { __kind__: "ok"; ok: T };
export type ResultErr = { __kind__: "err"; err: string };
export type Result<T = null> = ResultOk<T> | ResultErr;

export function isOk<T>(result: Result<T>): result is ResultOk<T> {
  return result.__kind__ === "ok";
}

export function isErr<T>(result: Result<T>): result is ResultErr {
  return result.__kind__ === "err";
}
