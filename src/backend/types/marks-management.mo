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

  // Question-wise marks: Q1a/Q1b/Q2a/Q2b/Q3a/Q3b — max 6 each
  // Descriptive: des30 (max 30), des15 (max 15), sha10 (max 10), asg5 (max 5)
  public type QuestionMarks = {
    q1a : Nat; // max 6
    q1b : Nat; // max 6
    q2a : Nat; // max 6
    q2b : Nat; // max 6
    q3a : Nat; // max 6
    q3b : Nat; // max 6
  };

  public type DescriptiveMarks = {
    des30 : Nat; // max 30
    des15 : Nat; // max 15
    sha10 : Nat; // max 10
    asg5  : Nat; // max 5
  };

  public type MarksEntry = {
    studentId : StudentId;
    subjectId : SubjectId;
    midType : MidType;
    questionMarks : QuestionMarks;
    descriptiveMarks : DescriptiveMarks;
    totalMarks : Nat;         // sum of all question + descriptive marks
    submissionStatus : SubmissionStatus;
    rejectionReason : ?Text;
    submittedBy : Principal;
    approvedBy : ?Principal;
    lockedAt : ?Timestamp;
    createdAt : Timestamp;
    updatedAt : Timestamp;
  };

  public type FinalMarks = {
    studentId : StudentId;
    subjectId : SubjectId;
    mid1Total : Nat;
    mid2Total : Nat;
    finalMark : Nat; // 80% best mid + 20% other mid, rounded
  };

  // Input types for API calls
  public type MarksEntryInput = {
    studentId : StudentId;
    subjectId : SubjectId;
    midType : MidType;
    questionMarks : QuestionMarks;
    descriptiveMarks : DescriptiveMarks;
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

  public type FacultyInput = {
    name : Text;
    email : Text;
    employeeId : Text;
    department : Text;
    role : Text;
    phone : Text;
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

  // Marks key for Map storage
  public type MarksKey = {
    studentId : StudentId;
    subjectId : SubjectId;
    midType : MidType;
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
};
