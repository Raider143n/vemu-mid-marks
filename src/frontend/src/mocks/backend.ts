import type { backendInterface, AnalyticsSummary, Department, Subject, Student, MarksEntry, ClassReport, UserProfile, SubmissionSummary, StudentMarksView } from "../backend";
import { MidType, SubmissionStatus, UserRole, UserRole__1 } from "../backend";
import type { Principal } from "@icp-sdk/core/principal";

const mockPrincipal = { toText: () => "aaaaa-aa" } as unknown as Principal;

const departments: Department[] = [
  { id: BigInt(1), code: "CSE", name: "Computer Science & Engineering" },
  { id: BigInt(2), code: "ECE", name: "Electronics & Communication Engineering" },
  { id: BigInt(3), code: "IT", name: "Information Technology" },
];

const subjects: Subject[] = [
  { id: BigInt(1), code: "CS301", name: "Data Structures", maxMarks: BigInt(30), departmentId: BigInt(1) },
  { id: BigInt(2), code: "CS302", name: "Operating Systems", maxMarks: BigInt(30), departmentId: BigInt(1) },
  { id: BigInt(3), code: "CS303", name: "Database Management", maxMarks: BigInt(30), departmentId: BigInt(1) },
  { id: BigInt(4), code: "EC301", name: "Digital Electronics", maxMarks: BigInt(30), departmentId: BigInt(2) },
  { id: BigInt(5), code: "IT301", name: "Web Technologies", maxMarks: BigInt(30), departmentId: BigInt(3) },
];

const students: Student[] = [
  { id: BigInt(1), rollNumber: "CSE001", name: "Arjun Sharma", departmentId: BigInt(1), semester: BigInt(3), section: "Section A", userId: mockPrincipal },
  { id: BigInt(2), rollNumber: "CSE002", name: "Priya Reddy", departmentId: BigInt(1), semester: BigInt(3), section: "Section A", userId: mockPrincipal },
  { id: BigInt(3), rollNumber: "CSE003", name: "Ravi Kumar", departmentId: BigInt(1), semester: BigInt(3), section: "Section A", userId: mockPrincipal },
  { id: BigInt(4), rollNumber: "CSE004", name: "Anitha Devi", departmentId: BigInt(1), semester: BigInt(3), section: "Section A", userId: mockPrincipal },
  { id: BigInt(5), rollNumber: "CSE005", name: "Suresh Babu", departmentId: BigInt(1), semester: BigInt(3), section: "Section A", userId: mockPrincipal },
];

const marksEntries: MarksEntry[] = [
  { studentId: BigInt(1), subjectId: BigInt(1), midType: MidType.Mid1, questionMarks: BigInt(20), assignmentMarks: BigInt(4), total: BigInt(24), submissionStatus: SubmissionStatus.Approved, submittedBy: mockPrincipal, approvedBy: mockPrincipal },
  { studentId: BigInt(2), subjectId: BigInt(1), midType: MidType.Mid1, questionMarks: BigInt(18), assignmentMarks: BigInt(5), total: BigInt(23), submissionStatus: SubmissionStatus.Approved, submittedBy: mockPrincipal, approvedBy: mockPrincipal },
  { studentId: BigInt(3), subjectId: BigInt(1), midType: MidType.Mid1, questionMarks: BigInt(22), assignmentMarks: BigInt(3), total: BigInt(25), submissionStatus: SubmissionStatus.Submitted, submittedBy: mockPrincipal },
  { studentId: BigInt(4), subjectId: BigInt(1), midType: MidType.Mid1, questionMarks: BigInt(15), assignmentMarks: BigInt(4), total: BigInt(19), submissionStatus: SubmissionStatus.Draft, submittedBy: mockPrincipal },
  { studentId: BigInt(5), subjectId: BigInt(1), midType: MidType.Mid1, questionMarks: BigInt(17), assignmentMarks: BigInt(3), total: BigInt(20), submissionStatus: SubmissionStatus.Draft, submittedBy: mockPrincipal },
];

const analyticsData: AnalyticsSummary = {
  totalStudents: BigInt(5),
  totalSubjects: BigInt(9),
  totalDepartments: BigInt(3),
  pendingApprovals: BigInt(2),
  approvedSubmissions: BigInt(2),
  overallPassRate: BigInt(80),
};

const pendingApprovals: SubmissionSummary[] = [
  { subjectId: BigInt(1), subjectName: "Data Structures", midType: MidType.Mid1, section: "Section A", totalStudents: BigInt(5), submittedBy: mockPrincipal, submittedAt: BigInt(Date.now()) },
  { subjectId: BigInt(2), subjectName: "Operating Systems", midType: MidType.Mid2, section: "Section A", totalStudents: BigInt(5), submittedBy: mockPrincipal, submittedAt: BigInt(Date.now()) },
];

const userProfile: UserProfile = {
  principal: mockPrincipal,
  username: "hod_demo",
  name: "Dr. P. Kothakota",
  role: UserRole.HOD,
  departmentId: BigInt(1),
};

const classReport: ClassReport = {
  subject: subjects[0],
  section: "Section A",
  entries: students.map((s, i) => ({
    student: s,
    mid1Entry: marksEntries[i],
    finalMarks: { studentId: s.id, subjectId: BigInt(1), mid1Total: BigInt(20 + i), mid2Total: BigInt(18 + i), finalMark: BigInt(22 + i) },
  })),
  averageMark: BigInt(22),
  passCount: BigInt(4),
  failCount: BigInt(1),
};

const studentMarksViews: StudentMarksView[] = [
  { subjectId: BigInt(1), subjectName: "Data Structures", mid1: marksEntries[0], finalMarks: { studentId: BigInt(1), subjectId: BigInt(1), mid1Total: BigInt(24), mid2Total: BigInt(22), finalMark: BigInt(23) } },
  { subjectId: BigInt(2), subjectName: "Operating Systems", mid1: { ...marksEntries[0], subjectId: BigInt(2), questionMarks: BigInt(19), total: BigInt(23) } },
];

export const mockBackend: backendInterface = {
  _initializeAccessControl: async () => undefined,
  addDepartment: async () => ({ __kind__: "ok", ok: BigInt(4) }),
  addFaculty: async () => ({ __kind__: "ok", ok: BigInt(1) }),
  addStudent: async () => ({ __kind__: "ok", ok: BigInt(6) }),
  addSubject: async () => ({ __kind__: "ok", ok: BigInt(10) }),
  approveMarks: async () => ({ __kind__: "ok", ok: null }),
  assignCallerUserRole: async () => undefined,
  deleteFaculty: async () => ({ __kind__: "ok", ok: null }),
  deleteStudent: async () => ({ __kind__: "ok", ok: null }),
  deleteSubject: async () => ({ __kind__: "ok", ok: null }),
  getAnalytics: async () => analyticsData,
  getCallerUserRole: async () => UserRole__1.admin,
  getClassReport: async () => classReport,
  getDepartments: async () => departments,
  getFaculty: async () => [],
  getMarksEntries: async () => marksEntries,
  getMyProfile: async () => userProfile,
  getPendingApprovals: async () => pendingApprovals,
  getStudentMarks: async () => studentMarksViews,
  getStudents: async () => students,
  getSubjects: async () => subjects,
  isCallerAdmin: async () => true,
  registerUser: async () => ({ __kind__: "ok", ok: null }),
  rejectMarks: async () => ({ __kind__: "ok", ok: null }),
  saveMarksEntry: async () => ({ __kind__: "ok", ok: null }),
  submitMarksForApproval: async () => ({ __kind__: "ok", ok: null }),
  updateFaculty: async () => ({ __kind__: "ok", ok: null }),
  updateStudent: async () => ({ __kind__: "ok", ok: null }),
  updateSubject: async () => ({ __kind__: "ok", ok: null }),
};
