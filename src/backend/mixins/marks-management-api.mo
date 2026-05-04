import Map "mo:core/Map";
import Runtime "mo:core/Runtime";
import AccessControl "mo:caffeineai-authorization/access-control";
import Types "../types/marks-management";
import Common "../types/common";
import Lib "../lib/marks-management";
import Principal "mo:core/Principal";

mixin (
  accessControlState : AccessControl.AccessControlState,
  users : Map.Map<Principal, Types.User>,
  departments : Map.Map<Common.DepartmentId, Types.Department>,
  subjects : Map.Map<Common.SubjectId, Types.Subject>,
  students : Map.Map<Common.StudentId, Types.Student>,
  marksEntries : Map.Map<Text, Types.MarksEntry>,
  faculty : Map.Map<Common.FacultyId, Types.Faculty>,
  deptCounter : { var value : Nat },
  subjectCounter : { var value : Nat },
  studentCounter : { var value : Nat },
  facultyCounter : { var value : Nat },
) {

  // ---- Authorization helpers ----

  func callerRole(caller : Principal) : ?Types.UserRole {
    switch (users.get(caller)) {
      case null { null };
      case (?u)  { ?u.role };
    };
  };

  func requireRole(caller : Principal, allowed : [Types.UserRole]) {
    switch (callerRole(caller)) {
      case null { Runtime.trap("Not registered") };
      case (?role) {
        let ok = allowed.any(func(r) {
          switch (r, role) {
            case (#HOD,          #HOD)          true;
            case (#ClassTeacher, #ClassTeacher) true;
            case (#SubjectTeacher, #SubjectTeacher) true;
            case (#Student,      #Student)      true;
            case _ false;
          };
        });
        if (not ok) Runtime.trap("Unauthorized");
      };
    };
  };

  func isHOD(caller : Principal) : Bool {
    switch (callerRole(caller)) {
      case (?(#HOD)) true;
      case _ false;
    };
  };

  func isHODOrClassTeacher(caller : Principal) : Bool {
    switch (callerRole(caller)) {
      case (?(#HOD))          true;
      case (?(#ClassTeacher)) true;
      case _ false;
    };
  };

  func isTeacher(caller : Principal) : Bool {
    switch (callerRole(caller)) {
      case (?(#HOD))            true;
      case (?(#ClassTeacher))   true;
      case (?(#SubjectTeacher)) true;
      case _ false;
    };
  };

  // ---- Department endpoints ----

  public query func getDepartments() : async [Types.Department] {
    Lib.getDepartments(departments);
  };

  public shared ({ caller }) func addDepartment(input : Types.DepartmentInput) : async Common.Result<Common.DepartmentId, Text> {
    requireRole(caller, [#HOD]);
    Lib.addDepartment(departments, deptCounter, input);
  };

  // ---- Subject endpoints ----

  /// Returns all subjects when departmentId is null, filtered otherwise.
  public query func getSubjects(departmentId : ?Common.DepartmentId) : async [Types.Subject] {
    Lib.getSubjects(subjects, departmentId);
  };

  public shared ({ caller }) func addSubject(input : Types.SubjectInput) : async Common.Result<Common.SubjectId, Text> {
    requireRole(caller, [#HOD, #ClassTeacher]);
    Lib.addSubject(subjects, subjectCounter, input);
  };

  public shared ({ caller }) func updateSubject(id : Common.SubjectId, input : Types.SubjectInput) : async Common.Result<(), Text> {
    requireRole(caller, [#HOD, #ClassTeacher]);
    Lib.updateSubject(subjects, id, input);
  };

  public shared ({ caller }) func deleteSubject(id : Common.SubjectId) : async Common.Result<(), Text> {
    requireRole(caller, [#HOD]);
    Lib.deleteSubject(subjects, id);
  };

  // ---- Student endpoints ----

  public query func getStudents(
    departmentId : ?Common.DepartmentId,
    semester : ?Nat,
    section : ?Text,
  ) : async [Types.Student] {
    Lib.getStudents(students, departmentId, semester, section);
  };

  public shared ({ caller }) func addStudent(input : Types.StudentInput) : async Common.Result<Common.StudentId, Text> {
    requireRole(caller, [#HOD, #ClassTeacher]);
    Lib.addStudent(students, studentCounter, input);
  };

  public shared ({ caller }) func updateStudent(id : Common.StudentId, input : Types.StudentInput) : async Common.Result<(), Text> {
    requireRole(caller, [#HOD, #ClassTeacher]);
    Lib.updateStudent(students, id, input);
  };

  public shared ({ caller }) func deleteStudent(id : Common.StudentId) : async Common.Result<(), Text> {
    requireRole(caller, [#HOD]);
    Lib.deleteStudent(students, id);
  };

  // ---- Marks entry endpoints ----

  /// Returns marks entries filtered by subject, midType, and optionally departmentId/semester/section.
  public query func getMarksEntries(
    subjectId : Common.SubjectId,
    midType : Types.MidType,
    departmentId : ?Common.DepartmentId,
    semester : ?Nat,
    section : ?Text,
  ) : async [Types.MarksEntry] {
    Lib.getMarksEntries(marksEntries, students, subjectId, midType, departmentId, semester, section);
  };

  public shared ({ caller }) func saveMarksEntry(entry : Types.MarksEntryInput) : async Common.Result<(), Text> {
    requireRole(caller, [#HOD, #ClassTeacher, #SubjectTeacher]);
    Lib.saveMarksEntry(marksEntries, entry, caller);
  };

  public shared ({ caller }) func submitMarksForApproval(
    subjectId : Common.SubjectId,
    midType : Types.MidType,
    section : Text,
  ) : async Common.Result<(), Text> {
    requireRole(caller, [#HOD, #ClassTeacher, #SubjectTeacher]);
    Lib.submitMarksForApproval(marksEntries, students, subjectId, midType, section, caller);
  };

  // ---- Approval workflow endpoints ----

  public shared ({ caller }) func approveMarks(
    subjectId : Common.SubjectId,
    midType : Types.MidType,
    section : Text,
  ) : async Common.Result<(), Text> {
    requireRole(caller, [#HOD, #ClassTeacher]);
    Lib.approveMarks(marksEntries, students, subjectId, midType, section, caller);
  };

  public shared ({ caller }) func rejectMarks(
    subjectId : Common.SubjectId,
    midType : Types.MidType,
    section : Text,
    reason : Text,
  ) : async Common.Result<(), Text> {
    requireRole(caller, [#HOD, #ClassTeacher]);
    Lib.rejectMarks(marksEntries, students, subjectId, midType, section, reason, caller);
  };

  public query ({ caller }) func getPendingApprovals() : async [Types.SubmissionSummary] {
    requireRole(caller, [#HOD, #ClassTeacher]);
    Lib.getPendingApprovals(marksEntries, subjects, students);
  };

  // ---- Student view endpoints ----

  public query ({ caller }) func getStudentMarks(studentId : Common.StudentId) : async [Types.StudentMarksView] {
    // Students can only see their own marks; teachers/HOD can see any
    switch (callerRole(caller)) {
      case (?(#Student)) {
        // Verify caller owns this student record
        switch (students.get(studentId)) {
          case null { Runtime.trap("Student not found") };
          case (?student) {
            if (not Principal.equal(student.userId, caller)) Runtime.trap("Unauthorized");
          };
        };
      };
      case null { Runtime.trap("Not registered") };
      case _ {}; // teachers + HOD can see any
    };
    Lib.getStudentMarks(marksEntries, subjects, studentId);
  };

  // ---- Reports and analytics ----

  public query func getClassReport(subjectId : Common.SubjectId, section : Text) : async Types.ClassReport {
    Lib.getClassReport(marksEntries, subjects, students, subjectId, section);
  };

  public query ({ caller }) func getAnalytics() : async Types.AnalyticsSummary {
    requireRole(caller, [#HOD, #ClassTeacher]);
    Lib.getAnalytics(students, subjects, departments, marksEntries);
  };

  // ---- User profile ----

  public query ({ caller }) func getMyProfile() : async ?Types.UserProfile {
    Lib.getMyProfile(users, caller);
  };

  public shared ({ caller }) func registerUser(
    username : Text,
    name : Text,
    role : Types.UserRole,
    departmentId : ?Common.DepartmentId,
  ) : async Common.Result<(), Text> {
    Lib.registerUser(users, caller, username, name, role, departmentId);
  };

  // ---- Faculty endpoints ----

  public query func getFaculty() : async [Types.Faculty] {
    Lib.getFaculty(faculty);
  };

  public shared ({ caller }) func addFaculty(input : Types.FacultyInput) : async Common.Result<Common.FacultyId, Text> {
    requireRole(caller, [#HOD]);
    Lib.addFaculty(faculty, facultyCounter, input);
  };

  public shared ({ caller }) func updateFaculty(id : Common.FacultyId, input : Types.FacultyInput) : async Common.Result<(), Text> {
    requireRole(caller, [#HOD]);
    Lib.updateFaculty(faculty, id, input);
  };

  public shared ({ caller }) func deleteFaculty(id : Common.FacultyId) : async Common.Result<(), Text> {
    requireRole(caller, [#HOD]);
    Lib.deleteFaculty(faculty, id);
  };
};
