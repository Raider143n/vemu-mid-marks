import Common "common";

module {
  public type UserId = Common.UserId;
  public type StudentId = Common.StudentId;
  public type SubjectId = Common.SubjectId;
  public type DepartmentId = Common.DepartmentId;
  public type FacultyId = Common.FacultyId;
  public type Timestamp = Common.Timestamp;

  public type UserRole = {
    #HOD;
    #ClassTeacher;
    #SubjectTeacher;
    #Student;
  };

  public type User = {
    principal : Principal;
    username : Text;
    role : UserRole;
    name : Text;
    departmentId : ?DepartmentId;
  };

  public type Department = {
    id : DepartmentId;
    name : Text;
    code : Text;
  };

  public type Subject = {
    id : SubjectId;
    name : Text;
    code : Text;
    departmentId : DepartmentId;
    maxMarks : Nat;
  };

  public type Student = {
    id : StudentId;
    rollNumber : Text;
    name : Text;
    departmentId : DepartmentId;
    semester : Nat;
    section : Text;
    userId : Principal;
  };

  public type MidType = { #Mid1; #Mid2 };

  public type SubmissionStatus = {
    #Draft;
    #Submitted;
    #Approved;
    #Rejected;
  };

  public type MarksEntry = {
    studentId : StudentId;
    subjectId : SubjectId;
    midType : MidType;
    questionMarks : Nat;
    assignmentMarks : Nat;
    total : Nat;
    submissionStatus : SubmissionStatus;
    rejectionReason : ?Text;
    submittedBy : Principal;
    approvedBy : ?Principal;
    lockedAt : ?Timestamp;
  };

  public type FinalMarks = {
    studentId : StudentId;
    subjectId : SubjectId;
    mid1Total : Nat;
    mid2Total : Nat;
    finalMark : Nat;
  };

  // Input types for API calls
  public type MarksEntryInput = {
    studentId : StudentId;
    subjectId : SubjectId;
    midType : MidType;
    questionMarks : Nat;
    assignmentMarks : Nat;
  };

  public type StudentInput = {
    rollNumber : Text;
    name : Text;
    departmentId : DepartmentId;
    semester : Nat;
    section : Text;
    userId : Principal;
  };

  public type SubjectInput = {
    name : Text;
    code : Text;
    departmentId : DepartmentId;
    maxMarks : Nat;
  };

  public type DepartmentInput = {
    name : Text;
    code : Text;
  };

  // View/Report types
  public type SubmissionSummary = {
    subjectId : SubjectId;
    subjectName : Text;
    section : Text;
    midType : MidType;
    submittedBy : Principal;
    totalStudents : Nat;
    submittedAt : Timestamp;
  };

  public type StudentMarksView = {
    subjectId : SubjectId;
    subjectName : Text;
    mid1 : ?MarksEntry;
    mid2 : ?MarksEntry;
    finalMarks : ?FinalMarks;
  };

  public type ClassReportEntry = {
    student : Student;
    mid1Entry : ?MarksEntry;
    mid2Entry : ?MarksEntry;
    finalMarks : ?FinalMarks;
  };

  public type ClassReport = {
    subject : Subject;
    section : Text;
    entries : [ClassReportEntry];
    passCount : Nat;
    failCount : Nat;
    averageMark : Nat;
  };

  public type AnalyticsSummary = {
    totalStudents : Nat;
    totalSubjects : Nat;
    totalDepartments : Nat;
    pendingApprovals : Nat;
    approvedSubmissions : Nat;
    overallPassRate : Nat;
  };

  public type UserProfile = {
    principal : Principal;
    username : Text;
    role : UserRole;
    name : Text;
    departmentId : ?DepartmentId;
  };

  // Marks entry key for storage
  public type MarksKey = {
    studentId : StudentId;
    subjectId : SubjectId;
    midType : MidType;
  };

  public type Faculty = {
    id : FacultyId;
    name : Text;
    email : Text;
    employeeId : Text;
    department : Text;
    role : Text;
    phone : Text;
    createdAt : Timestamp;
  };

  public type FacultyInput = {
    name : Text;
    email : Text;
    employeeId : Text;
    department : Text;
    role : Text;
    phone : Text;
  };
};
