import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export type Timestamp = bigint;
export type Result_2 = {
    __kind__: "ok";
    ok: StudentId;
} | {
    __kind__: "err";
    err: string;
};
export interface MarksEntryInput {
    studentId: StudentId;
    descriptiveMarks: DescriptiveMarks;
    midType: MidType;
    subjectId: SubjectId;
    questionMarks: QuestionMarks;
}
export interface AnalyticsSummary {
    pendingApprovals: bigint;
    overallPassRate: bigint;
    totalDepartments: bigint;
    totalStudents: bigint;
    totalSubjects: bigint;
    approvedSubmissions: bigint;
}
export type DepartmentId = bigint;
export interface StudentInput {
    semester: bigint;
    userId: Principal;
    name: string;
    section: string;
    rollNumber: string;
    departmentId: DepartmentId;
}
export interface Faculty {
    id: FacultyId;
    name: string;
    createdAt: Timestamp;
    role: string;
    email: string;
    employeeId: string;
    phone: string;
    department: string;
}
export interface DescriptiveMarks {
    asg5: bigint;
    sha10: bigint;
    des15: bigint;
    des30: bigint;
}
export type Result_1 = {
    __kind__: "ok";
    ok: SubjectId;
} | {
    __kind__: "err";
    err: string;
};
export type Result_4 = {
    __kind__: "ok";
    ok: DepartmentId;
} | {
    __kind__: "err";
    err: string;
};
export type FacultyId = bigint;
export interface Subject {
    id: SubjectId;
    code: string;
    name: string;
    maxMarks: bigint;
    departmentId: DepartmentId;
}
export type SubjectId = bigint;
export interface Student {
    id: StudentId;
    semester: bigint;
    userId: Principal;
    name: string;
    section: string;
    rollNumber: string;
    departmentId: DepartmentId;
}
export interface ClassReportEntry {
    mid1Entry?: MarksEntry;
    finalMarks?: FinalMarks;
    mid2Entry?: MarksEntry;
    student: Student;
}
export interface FinalMarks {
    studentId: StudentId;
    mid2Total: bigint;
    finalMark: bigint;
    subjectId: SubjectId;
    mid1Total: bigint;
}
export interface SubmissionSummary {
    subjectName: string;
    section: string;
    totalStudents: bigint;
    submittedAt: Timestamp;
    submittedBy: Principal;
    midType: MidType;
    subjectId: SubjectId;
}
export interface ClassReport {
    subject: Subject;
    section: string;
    averageMark: bigint;
    entries: Array<ClassReportEntry>;
    passCount: bigint;
    failCount: bigint;
}
export interface StudentMarksView {
    subjectName: string;
    finalMarks?: FinalMarks;
    mid1?: MarksEntry;
    mid2?: MarksEntry;
    subjectId: SubjectId;
}
export type StudentId = bigint;
export interface QuestionMarks {
    q1a: bigint;
    q1b: bigint;
    q2a: bigint;
    q2b: bigint;
    q3a: bigint;
    q3b: bigint;
}
export interface SubjectInput {
    code: string;
    name: string;
    maxMarks: bigint;
    departmentId: DepartmentId;
}
export interface MarksEntry {
    totalMarks: bigint;
    studentId: StudentId;
    approvedBy?: Principal;
    createdAt: Timestamp;
    rejectionReason?: string;
    submittedBy: Principal;
    submissionStatus: SubmissionStatus;
    descriptiveMarks: DescriptiveMarks;
    midType: MidType;
    updatedAt: Timestamp;
    subjectId: SubjectId;
    lockedAt?: Timestamp;
    questionMarks: QuestionMarks;
}
export interface Department {
    id: DepartmentId;
    code: string;
    name: string;
}
export type Result = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: string;
};
export type Result_3 = {
    __kind__: "ok";
    ok: FacultyId;
} | {
    __kind__: "err";
    err: string;
};
export interface DepartmentInput {
    code: string;
    name: string;
}
export interface FacultyInput {
    name: string;
    role: string;
    email: string;
    employeeId: string;
    phone: string;
    department: string;
}
export interface UserProfile {
    principal: Principal;
    username: string;
    name: string;
    role: UserRole;
    departmentId?: DepartmentId;
}
export enum MidType {
    Mid1 = "Mid1",
    Mid2 = "Mid2"
}
export enum SubmissionStatus {
    Approved = "Approved",
    Draft = "Draft",
    Rejected = "Rejected",
    Submitted = "Submitted"
}
export enum UserRole {
    HOD = "HOD",
    SubjectTeacher = "SubjectTeacher",
    ClassTeacher = "ClassTeacher",
    Student = "Student"
}
export enum UserRole__1 {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addDepartment(input: DepartmentInput): Promise<Result_4>;
    addFaculty(input: FacultyInput): Promise<Result_3>;
    addStudent(input: StudentInput): Promise<Result_2>;
    addSubject(input: SubjectInput): Promise<Result_1>;
    approveMarks(subjectId: SubjectId, midType: MidType, section: string): Promise<Result>;
    assignCallerUserRole(user: Principal, role: UserRole__1): Promise<void>;
    deleteFaculty(id: FacultyId): Promise<Result>;
    deleteStudent(id: StudentId): Promise<Result>;
    deleteSubject(id: SubjectId): Promise<Result>;
    getAnalytics(): Promise<AnalyticsSummary>;
    getCallerUserRole(): Promise<UserRole__1>;
    getClassReport(subjectId: SubjectId, section: string): Promise<ClassReport>;
    getDepartments(): Promise<Array<Department>>;
    getFaculty(): Promise<Array<Faculty>>;
    getMarksEntries(subjectId: SubjectId, midType: MidType, departmentId: DepartmentId | null, semester: bigint | null, section: string | null): Promise<Array<MarksEntry>>;
    getMyProfile(): Promise<UserProfile | null>;
    getPendingApprovals(): Promise<Array<SubmissionSummary>>;
    getStudentMarks(studentId: StudentId): Promise<Array<StudentMarksView>>;
    getStudents(departmentId: DepartmentId | null, semester: bigint | null, section: string | null): Promise<Array<Student>>;
    getSubjects(departmentId: DepartmentId | null): Promise<Array<Subject>>;
    isCallerAdmin(): Promise<boolean>;
    registerUser(username: string, name: string, role: UserRole, departmentId: DepartmentId | null): Promise<Result>;
    rejectMarks(subjectId: SubjectId, midType: MidType, section: string, reason: string): Promise<Result>;
    saveMarksEntry(entry: MarksEntryInput): Promise<Result>;
    submitMarksForApproval(subjectId: SubjectId, midType: MidType, section: string): Promise<Result>;
    updateFaculty(id: FacultyId, input: FacultyInput): Promise<Result>;
    updateStudent(id: StudentId, input: StudentInput): Promise<Result>;
    updateSubject(id: SubjectId, input: SubjectInput): Promise<Result>;
}
