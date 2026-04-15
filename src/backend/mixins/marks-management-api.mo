import Map "mo:core/Map";
import Runtime "mo:core/Runtime";
import AccessControl "mo:caffeineai-authorization/access-control";
import Types "../types/marks-management";
import Common "../types/common";
import Lib "../lib/marks-management";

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

  func requireRole(caller : Principal, roles : [Types.UserRole]) {
    switch (users.get(caller)) {
      case (null) { Runtime.trap("Unauthorized: User not registered") };
      case (?user) {
        let hasRole = roles.find(func(r) { r == user.role }) != null;
        if (not hasRole) {
          Runtime.trap("Unauthorized: Insufficient role");
        };
      };
    };
  };

  func isHOD(caller : Principal) : Bool {
    switch (users.get(caller)) {
      case (?u) { u.role == #HOD };
      case (null) { false };
    };
  };

  func isHODOrClassTeacher(caller : Principal) : Bool {
    switch (users.get(caller)) {
      case (?u) { u.role == #HOD or u.role == #ClassTeacher };
      case (null) { false };
    };
  };

  func isTeacher(caller : Principal) : Bool {
    switch (users.get(caller)) {
      case (?u) { u.role == #HOD or u.role == #ClassTeacher or u.role == #SubjectTeacher };
      case (null) { false };
    };
  };

  // ---- Department endpoints ----

  public query func getDepartments() : async [Types.Department] {
    Lib.getDepartments(departments);
  };

  public shared ({ caller }) func addDepartment(input : Types.DepartmentInput) : async Common.Result<Common.DepartmentId, Text> {
    if (not isHOD(caller)) { return #err("Unauthorized: Only HOD can add departments") };
    Lib.addDepartment(departments, deptCounter, input);
  };

  // ---- Subject endpoints ----

  public query func getSubjects(departmentId : ?Common.DepartmentId) : async [Types.Subject] {
    Lib.getSubjects(subjects, departmentId);
  };

  public shared ({ caller }) func addSubject(input : Types.SubjectInput) : async Common.Result<Common.SubjectId, Text> {
    if (not isHOD(caller)) { return #err("Unauthorized: Only HOD can add subjects") };
    Lib.addSubject(subjects, subjectCounter, input);
  };

  public shared ({ caller }) func updateSubject(id : Common.SubjectId, input : Types.SubjectInput) : async Common.Result<(), Text> {
    if (not isHOD(caller)) { return #err("Unauthorized: Only HOD can update subjects") };
    Lib.updateSubject(subjects, id, input);
  };

  public shared ({ caller }) func deleteSubject(id : Common.SubjectId) : async Common.Result<(), Text> {
    if (not isHOD(caller)) { return #err("Unauthorized: Only HOD can delete subjects") };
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
    if (not isHODOrClassTeacher(caller)) { return #err("Unauthorized: Only HOD or Class Teacher can add students") };
    Lib.addStudent(students, studentCounter, input);
  };

  public shared ({ caller }) func updateStudent(id : Common.StudentId, input : Types.StudentInput) : async Common.Result<(), Text> {
    if (not isHODOrClassTeacher(caller)) { return #err("Unauthorized: Only HOD or Class Teacher can update students") };
    Lib.updateStudent(students, id, input);
  };

  public shared ({ caller }) func deleteStudent(id : Common.StudentId) : async Common.Result<(), Text> {
    if (not isHOD(caller)) { return #err("Unauthorized: Only HOD can delete students") };
    Lib.deleteStudent(students, id);
  };

  // ---- Marks entry endpoints ----

  public query func getMarksEntries(
    subjectId : Common.SubjectId,
    midType : Types.MidType,
    section : Text,
  ) : async [Types.MarksEntry] {
    Lib.getMarksEntries(marksEntries, students, subjectId, midType, section);
  };

  public shared ({ caller }) func saveMarksEntry(entry : Types.MarksEntryInput) : async Common.Result<(), Text> {
    if (not isTeacher(caller)) { return #err("Unauthorized: Only teachers can enter marks") };
    Lib.saveMarksEntry(marksEntries, entry, caller);
  };

  public shared ({ caller }) func submitMarksForApproval(
    subjectId : Common.SubjectId,
    midType : Types.MidType,
    section : Text,
  ) : async Common.Result<(), Text> {
    if (not isTeacher(caller)) { return #err("Unauthorized: Only teachers can submit marks") };
    Lib.submitMarksForApproval(marksEntries, students, subjectId, midType, section, caller);
  };

  // ---- Approval workflow endpoints ----

  public shared ({ caller }) func approveMarks(
    subjectId : Common.SubjectId,
    midType : Types.MidType,
    section : Text,
  ) : async Common.Result<(), Text> {
    if (not isHODOrClassTeacher(caller)) { return #err("Unauthorized: Only HOD or Class Teacher can approve marks") };
    Lib.approveMarks(marksEntries, students, subjectId, midType, section, caller);
  };

  public shared ({ caller }) func rejectMarks(
    subjectId : Common.SubjectId,
    midType : Types.MidType,
    section : Text,
    reason : Text,
  ) : async Common.Result<(), Text> {
    if (not isHODOrClassTeacher(caller)) { return #err("Unauthorized: Only HOD or Class Teacher can reject marks") };
    Lib.rejectMarks(marksEntries, students, subjectId, midType, section, reason, caller);
  };

  public query ({ caller }) func getPendingApprovals() : async [Types.SubmissionSummary] {
    if (not isHODOrClassTeacher(caller)) { Runtime.trap("Unauthorized: Only HOD or Class Teacher can view pending approvals") };
    Lib.getPendingApprovals(marksEntries, subjects, students);
  };

  // ---- Student view endpoints ----

  public query ({ caller }) func getStudentMarks(studentId : Common.StudentId) : async [Types.StudentMarksView] {
    // Students can only view their own marks; teachers can view any
    switch (users.get(caller)) {
      case (null) { Runtime.trap("Unauthorized: User not registered") };
      case (?user) {
        switch (user.role) {
          case (#Student) {
            // Find student record linked to this principal
            let myStudent = students.values().find(func(s) { s.userId == caller });
            switch (myStudent) {
              case (null) { Runtime.trap("Unauthorized: No student record linked to your account") };
              case (?s) {
                if (s.id != studentId) { Runtime.trap("Unauthorized: Can only view your own marks") };
              };
            };
          };
          case (_) {}; // Teachers and HOD can view any student
        };
      };
    };
    Lib.getStudentMarks(marksEntries, subjects, studentId);
  };

  // ---- Reports and analytics ----

  public query func getClassReport(subjectId : Common.SubjectId, section : Text) : async Types.ClassReport {
    Lib.getClassReport(marksEntries, subjects, students, subjectId, section);
  };

  public query ({ caller }) func getAnalytics() : async Types.AnalyticsSummary {
    if (not isHOD(caller)) { Runtime.trap("Unauthorized: Only HOD can view analytics") };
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

  // ---- Faculty endpoints (HOD only) ----

  public query func getFaculty() : async [Types.Faculty] {
    Lib.getFaculty(faculty);
  };

  public shared ({ caller }) func addFaculty(input : Types.FacultyInput) : async Common.Result<Common.FacultyId, Text> {
    if (not isHOD(caller)) { return #err("Unauthorized: Only HOD can add faculty") };
    Lib.addFaculty(faculty, facultyCounter, input);
  };

  public shared ({ caller }) func updateFaculty(id : Common.FacultyId, input : Types.FacultyInput) : async Common.Result<(), Text> {
    if (not isHOD(caller)) { return #err("Unauthorized: Only HOD can update faculty") };
    Lib.updateFaculty(faculty, id, input);
  };

  public shared ({ caller }) func deleteFaculty(id : Common.FacultyId) : async Common.Result<(), Text> {
    if (not isHOD(caller)) { return #err("Unauthorized: Only HOD can delete faculty") };
    Lib.deleteFaculty(faculty, id);
  };
};
