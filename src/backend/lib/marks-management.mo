import Types "../types/marks-management";
import Common "../types/common";
import Map "mo:core/Map";
import Float "mo:core/Float";
import Int "mo:core/Int";
import Int64 "mo:core/Int64";
import Time "mo:core/Time";

module {
  public type StudentId = Common.StudentId;
  public type SubjectId = Common.SubjectId;
  public type DepartmentId = Common.DepartmentId;
  public type FacultyId = Common.FacultyId;

  // ---- Key helpers ----
  func midTypeText(m : Types.MidType) : Text {
    switch (m) { case (#Mid1) "Mid1"; case (#Mid2) "Mid2" };
  };

  public func marksKey(studentId : StudentId, subjectId : SubjectId, midType : Types.MidType) : Text {
    studentId.toText() # ":" # subjectId.toText() # ":" # midTypeText(midType);
  };

  // ---- Counter helpers ----
  public func nextId(counter : { var value : Nat }) : Nat {
    let id = counter.value;
    counter.value += 1;
    id;
  };

  // ---- Department logic ----
  public func addDepartment(
    departments : Map.Map<DepartmentId, Types.Department>,
    counter : { var value : Nat },
    input : Types.DepartmentInput,
  ) : Common.Result<DepartmentId, Text> {
    let id = nextId(counter);
    let dept : Types.Department = { id; name = input.name; code = input.code };
    departments.add(id, dept);
    #ok(id);
  };

  public func getDepartments(
    departments : Map.Map<DepartmentId, Types.Department>
  ) : [Types.Department] {
    departments.values().toArray();
  };

  // ---- Subject logic ----
  public func addSubject(
    subjects : Map.Map<SubjectId, Types.Subject>,
    counter : { var value : Nat },
    input : Types.SubjectInput,
  ) : Common.Result<SubjectId, Text> {
    let id = nextId(counter);
    let subject : Types.Subject = {
      id;
      name = input.name;
      code = input.code;
      departmentId = input.departmentId;
      maxMarks = input.maxMarks;
    };
    subjects.add(id, subject);
    #ok(id);
  };

  public func updateSubject(
    subjects : Map.Map<SubjectId, Types.Subject>,
    id : SubjectId,
    input : Types.SubjectInput,
  ) : Common.Result<(), Text> {
    switch (subjects.get(id)) {
      case (null) { #err("Subject not found") };
      case (?existing) {
        subjects.add(id, { existing with name = input.name; code = input.code; departmentId = input.departmentId; maxMarks = input.maxMarks });
        #ok(());
      };
    };
  };

  public func deleteSubject(
    subjects : Map.Map<SubjectId, Types.Subject>,
    id : SubjectId,
  ) : Common.Result<(), Text> {
    switch (subjects.get(id)) {
      case (null) { #err("Subject not found") };
      case (?_) {
        subjects.remove(id);
        #ok(());
      };
    };
  };

  public func getSubjects(
    subjects : Map.Map<SubjectId, Types.Subject>,
    departmentId : ?DepartmentId,
  ) : [Types.Subject] {
    switch (departmentId) {
      case (null) { subjects.values().toArray() };
      case (?deptId) {
        subjects.values().filter(func(s) { s.departmentId == deptId }).toArray()
      };
    };
  };

  // ---- Student logic ----
  public func addStudent(
    students : Map.Map<StudentId, Types.Student>,
    counter : { var value : Nat },
    input : Types.StudentInput,
  ) : Common.Result<StudentId, Text> {
    let id = nextId(counter);
    let student : Types.Student = {
      id;
      rollNumber = input.rollNumber;
      name = input.name;
      departmentId = input.departmentId;
      semester = input.semester;
      section = input.section;
      userId = input.userId;
    };
    students.add(id, student);
    #ok(id);
  };

  public func updateStudent(
    students : Map.Map<StudentId, Types.Student>,
    id : StudentId,
    input : Types.StudentInput,
  ) : Common.Result<(), Text> {
    switch (students.get(id)) {
      case (null) { #err("Student not found") };
      case (?existing) {
        students.add(id, { existing with rollNumber = input.rollNumber; name = input.name; departmentId = input.departmentId; semester = input.semester; section = input.section; userId = input.userId });
        #ok(());
      };
    };
  };

  public func deleteStudent(
    students : Map.Map<StudentId, Types.Student>,
    id : StudentId,
  ) : Common.Result<(), Text> {
    switch (students.get(id)) {
      case (null) { #err("Student not found") };
      case (?_) {
        students.remove(id);
        #ok(());
      };
    };
  };

  public func getStudents(
    students : Map.Map<StudentId, Types.Student>,
    departmentId : ?DepartmentId,
    semester : ?Nat,
    section : ?Text,
  ) : [Types.Student] {
    students.values().filter(func(s) {
      let deptMatch = switch (departmentId) { case (null) true; case (?d) s.departmentId == d };
      let semMatch = switch (semester) { case (null) true; case (?sem) s.semester == sem };
      let secMatch = switch (section) { case (null) true; case (?sec) s.section == sec };
      deptMatch and semMatch and secMatch;
    }).toArray();
  };

  // ---- Marks logic ----
  public func saveMarksEntry(
    marksEntries : Map.Map<Text, Types.MarksEntry>,
    input : Types.MarksEntryInput,
    caller : Principal,
  ) : Common.Result<(), Text> {
    if (input.questionMarks > 25) {
      return #err("Question marks cannot exceed 25");
    };
    if (input.assignmentMarks > 5) {
      return #err("Assignment marks cannot exceed 5");
    };
    let key = marksKey(input.studentId, input.subjectId, input.midType);
    // Check if marks are locked (approved)
    switch (marksEntries.get(key)) {
      case (?existing) {
        switch (existing.submissionStatus) {
          case (#Approved) { return #err("Marks are locked after approval") };
          case (_) {};
        };
      };
      case (null) {};
    };
    let entry : Types.MarksEntry = {
      studentId = input.studentId;
      subjectId = input.subjectId;
      midType = input.midType;
      questionMarks = input.questionMarks;
      assignmentMarks = input.assignmentMarks;
      total = input.questionMarks + input.assignmentMarks;
      submissionStatus = #Draft;
      rejectionReason = null;
      submittedBy = caller;
      approvedBy = null;
      lockedAt = null;
    };
    marksEntries.add(key, entry);
    #ok(());
  };

  public func getMarksEntries(
    marksEntries : Map.Map<Text, Types.MarksEntry>,
    students : Map.Map<StudentId, Types.Student>,
    subjectId : SubjectId,
    midType : Types.MidType,
    section : Text,
  ) : [Types.MarksEntry] {
    // Get all students in that section
    let sectionStudentIds = students.values()
      .filter(func(s) { s.section == section })
      .map(func(s) { s.id })
      .toArray();

    sectionStudentIds.filterMap(func(sid) {
      let key = marksKey(sid, subjectId, midType);
      marksEntries.get(key);
    });
  };

  public func submitMarksForApproval(
    marksEntries : Map.Map<Text, Types.MarksEntry>,
    students : Map.Map<StudentId, Types.Student>,
    subjectId : SubjectId,
    midType : Types.MidType,
    section : Text,
    _caller : Principal,
  ) : Common.Result<(), Text> {
    let sectionStudents = students.values()
      .filter(func(s) { s.section == section })
      .toArray();

    var updated = 0;
    for (student in sectionStudents.values()) {
      let key = marksKey(student.id, subjectId, midType);
      switch (marksEntries.get(key)) {
        case (?entry) {
          switch (entry.submissionStatus) {
            case (#Draft) {
              marksEntries.add(key, { entry with submissionStatus = #Submitted });
              updated += 1;
            };
            case (_) {};
          };
        };
        case (null) {};
      };
    };
    if (updated == 0) {
      #err("No draft marks entries found for this section/subject/mid");
    } else {
      #ok(());
    };
  };

  public func approveMarks(
    marksEntries : Map.Map<Text, Types.MarksEntry>,
    students : Map.Map<StudentId, Types.Student>,
    subjectId : SubjectId,
    midType : Types.MidType,
    section : Text,
    caller : Principal,
  ) : Common.Result<(), Text> {
    let sectionStudents = students.values()
      .filter(func(s) { s.section == section })
      .toArray();

    var updated = 0;
    let now = Time.now();
    for (student in sectionStudents.values()) {
      let key = marksKey(student.id, subjectId, midType);
      switch (marksEntries.get(key)) {
        case (?entry) {
          switch (entry.submissionStatus) {
            case (#Submitted) {
              marksEntries.add(key, { entry with submissionStatus = #Approved; approvedBy = ?caller; lockedAt = ?now });
              updated += 1;
            };
            case (_) {};
          };
        };
        case (null) {};
      };
    };
    if (updated == 0) {
      #err("No submitted marks entries found for this section/subject/mid");
    } else {
      #ok(());
    };
  };

  public func rejectMarks(
    marksEntries : Map.Map<Text, Types.MarksEntry>,
    students : Map.Map<StudentId, Types.Student>,
    subjectId : SubjectId,
    midType : Types.MidType,
    section : Text,
    reason : Text,
    _caller : Principal,
  ) : Common.Result<(), Text> {
    let sectionStudents = students.values()
      .filter(func(s) { s.section == section })
      .toArray();

    var updated = 0;
    for (student in sectionStudents.values()) {
      let key = marksKey(student.id, subjectId, midType);
      switch (marksEntries.get(key)) {
        case (?entry) {
          switch (entry.submissionStatus) {
            case (#Submitted) {
              marksEntries.add(key, { entry with submissionStatus = #Rejected; rejectionReason = ?reason });
              updated += 1;
            };
            case (_) {};
          };
        };
        case (null) {};
      };
    };
    if (updated == 0) {
      #err("No submitted marks entries found for this section/subject/mid");
    } else {
      #ok(());
    };
  };

  public func getPendingApprovals(
    marksEntries : Map.Map<Text, Types.MarksEntry>,
    subjects : Map.Map<SubjectId, Types.Subject>,
    students : Map.Map<StudentId, Types.Student>,
  ) : [Types.SubmissionSummary] {
    // Group submitted entries by (subjectId, midType, section)
    // Use a Map keyed by "subjectId:midType:section" to deduplicate
    let groups = Map.empty<Text, Types.SubmissionSummary>();
    for ((_, entry) in marksEntries.entries()) {
      switch (entry.submissionStatus) {
        case (#Submitted) {
          let subjectName = switch (subjects.get(entry.subjectId)) {
            case (?s) s.name;
            case (null) "";
          };
          let section = switch (students.get(entry.studentId)) {
            case (?s) s.section;
            case (null) "";
          };
          let groupKey = entry.subjectId.toText() # ":" # midTypeText(entry.midType) # ":" # section;
          switch (groups.get(groupKey)) {
            case (?existing) {
              groups.add(groupKey, { existing with totalStudents = existing.totalStudents + 1 });
            };
            case (null) {
              groups.add(groupKey, {
                subjectId = entry.subjectId;
                subjectName;
                section;
                midType = entry.midType;
                submittedBy = entry.submittedBy;
                totalStudents = 1;
                submittedAt = switch (entry.lockedAt) { case (?t) t; case (null) Time.now() };
              });
            };
          };
        };
        case (_) {};
      };
    };
    groups.values().toArray();
  };

  // ---- Computed marks ----
  public func computeFinalMarks(mid1Total : Nat, mid2Total : Nat) : Nat {
    let best = if (mid1Total >= mid2Total) mid1Total else mid2Total;
    let other = if (mid1Total >= mid2Total) mid2Total else mid1Total;
    let result = Float.floor(Float.fromInt64(Int64.fromInt(best)) * 0.8 + Float.fromInt64(Int64.fromInt(other)) * 0.2);
    result.toInt().toNat();
  };

  public func getStudentMarks(
    marksEntries : Map.Map<Text, Types.MarksEntry>,
    subjects : Map.Map<SubjectId, Types.Subject>,
    studentId : StudentId,
  ) : [Types.StudentMarksView] {
    let result = Map.empty<SubjectId, Types.StudentMarksView>();
    for ((_, entry) in marksEntries.entries()) {
      if (entry.studentId == studentId) {
        let subjectName = switch (subjects.get(entry.subjectId)) {
          case (?s) s.name;
          case (null) "";
        };
        let existing = switch (result.get(entry.subjectId)) {
          case (?v) v;
          case (null) {
            { subjectId = entry.subjectId; subjectName; mid1 = null; mid2 = null; finalMarks = null }
          };
        };
        let updated = switch (entry.midType) {
          case (#Mid1) { { existing with mid1 = ?entry } };
          case (#Mid2) { { existing with mid2 = ?entry } };
        };
        // Compute final marks if both mids available
        let withFinal = switch (updated.mid1, updated.mid2) {
          case (?m1, ?m2) {
            let fm = computeFinalMarks(m1.total, m2.total);
            { updated with finalMarks = ?{ studentId; subjectId = entry.subjectId; mid1Total = m1.total; mid2Total = m2.total; finalMark = fm } };
          };
          case (_) { updated };
        };
        result.add(entry.subjectId, withFinal);
      };
    };
    result.values().toArray();
  };

  public func getClassReport(
    marksEntries : Map.Map<Text, Types.MarksEntry>,
    subjects : Map.Map<SubjectId, Types.Subject>,
    students : Map.Map<StudentId, Types.Student>,
    subjectId : SubjectId,
    section : Text,
  ) : Types.ClassReport {
    let subject = switch (subjects.get(subjectId)) {
      case (?s) s;
      case (null) { { id = 0; name = "Unknown"; code = ""; departmentId = 0; maxMarks = 30 } };
    };
    let sectionStudents = students.values()
      .filter(func(s) { s.section == section })
      .toArray();

    var passCount = 0;
    var failCount = 0;
    var totalMarks = 0;

    let entries = sectionStudents.map(func(student) {
      let mid1 = marksEntries.get(marksKey(student.id, subjectId, #Mid1));
      let mid2 = marksEntries.get(marksKey(student.id, subjectId, #Mid2));
      let finalMarks : ?Types.FinalMarks = switch (mid1, mid2) {
        case (?m1, ?m2) {
          let fm = computeFinalMarks(m1.total, m2.total);
          totalMarks += fm;
          if (fm >= 15) { passCount += 1 } else { failCount += 1 };
          ?{ studentId = student.id; subjectId; mid1Total = m1.total; mid2Total = m2.total; finalMark = fm };
        };
        case (?m1, null) {
          let fm = computeFinalMarks(m1.total, 0);
          totalMarks += fm;
          if (fm >= 15) { passCount += 1 } else { failCount += 1 };
          ?{ studentId = student.id; subjectId; mid1Total = m1.total; mid2Total = 0; finalMark = fm };
        };
        case (null, ?m2) {
          let fm = computeFinalMarks(0, m2.total);
          totalMarks += fm;
          if (fm >= 15) { passCount += 1 } else { failCount += 1 };
          ?{ studentId = student.id; subjectId; mid1Total = 0; mid2Total = m2.total; finalMark = fm };
        };
        case (null, null) { null };
      };
      { student; mid1Entry = mid1; mid2Entry = mid2; finalMarks };
    });

    let totalWithMarks = passCount + failCount;
    let averageMark = if (totalWithMarks == 0) 0 else totalMarks / totalWithMarks;

    { subject; section; entries; passCount; failCount; averageMark };
  };

  public func getAnalytics(
    students : Map.Map<StudentId, Types.Student>,
    subjects : Map.Map<SubjectId, Types.Subject>,
    departments : Map.Map<DepartmentId, Types.Department>,
    marksEntries : Map.Map<Text, Types.MarksEntry>,
  ) : Types.AnalyticsSummary {
    var pendingApprovals = 0;
    var approvedSubmissions = 0;

    for ((_, entry) in marksEntries.entries()) {
      switch (entry.submissionStatus) {
        case (#Submitted) { pendingApprovals += 1 };
        case (#Approved) { approvedSubmissions += 1 };
        case (_) {};
      };
    };

    // Compute overall pass rate across all students/subjects with final marks available
    // Use a simple approach: count entries where finalMark >= 15
    let studentIds = students.keys().toArray();
    var studentWithAnyMark = 0;
    var studentsPassed = 0;
    for (sid in studentIds.values()) {
      let views = getStudentMarks(marksEntries, subjects, sid);
      for (view in views.values()) {
        switch (view.finalMarks) {
          case (?fm) {
            studentWithAnyMark += 1;
            if (fm.finalMark >= 15) { studentsPassed += 1 };
          };
          case (null) {};
        };
      };
    };

    let overallPassRate = if (studentWithAnyMark == 0) 0 else (studentsPassed * 100) / studentWithAnyMark;

    {
      totalStudents = students.size();
      totalSubjects = subjects.size();
      totalDepartments = departments.size();
      pendingApprovals;
      approvedSubmissions;
      overallPassRate;
    };
  };

  // ---- User registration ----
  public func registerUser(
    users : Map.Map<Principal, Types.User>,
    caller : Principal,
    username : Text,
    name : Text,
    role : Types.UserRole,
    departmentId : ?DepartmentId,
  ) : Common.Result<(), Text> {
    switch (users.get(caller)) {
      case (?_) { #err("User already registered") };
      case (null) {
        let user : Types.User = { principal = caller; username; role; name; departmentId };
        users.add(caller, user);
        #ok(());
      };
    };
  };

  public func getMyProfile(
    users : Map.Map<Principal, Types.User>,
    caller : Principal,
  ) : ?Types.UserProfile {
    switch (users.get(caller)) {
      case (null) { null };
      case (?u) {
        ?{ principal = u.principal; username = u.username; role = u.role; name = u.name; departmentId = u.departmentId }
      };
    };
  };

  // ---- Faculty logic ----
  public func addFaculty(
    faculty : Map.Map<FacultyId, Types.Faculty>,
    counter : { var value : Nat },
    input : Types.FacultyInput,
  ) : Common.Result<FacultyId, Text> {
    // Check for duplicate email
    let emailExists = faculty.values().find(func(f) { f.email == input.email }) != null;
    if (emailExists) { return #err("A faculty member with this email already exists") };
    // Check for duplicate employeeId
    let empIdExists = faculty.values().find(func(f) { f.employeeId == input.employeeId }) != null;
    if (empIdExists) { return #err("A faculty member with this employee ID already exists") };
    let id = nextId(counter);
    let member : Types.Faculty = {
      id;
      name = input.name;
      email = input.email;
      employeeId = input.employeeId;
      department = input.department;
      role = input.role;
      phone = input.phone;
      createdAt = Time.now();
    };
    faculty.add(id, member);
    #ok(id);
  };

  public func getFaculty(
    faculty : Map.Map<FacultyId, Types.Faculty>
  ) : [Types.Faculty] {
    faculty.values().toArray();
  };

  public func updateFaculty(
    faculty : Map.Map<FacultyId, Types.Faculty>,
    id : FacultyId,
    input : Types.FacultyInput,
  ) : Common.Result<(), Text> {
    switch (faculty.get(id)) {
      case (null) { #err("Faculty member not found") };
      case (?existing) {
        // Check duplicate email (excluding self)
        let emailExists = faculty.values().find(func(f) { f.email == input.email and f.id != id }) != null;
        if (emailExists) { return #err("A faculty member with this email already exists") };
        // Check duplicate employeeId (excluding self)
        let empIdExists = faculty.values().find(func(f) { f.employeeId == input.employeeId and f.id != id }) != null;
        if (empIdExists) { return #err("A faculty member with this employee ID already exists") };
        faculty.add(id, { existing with name = input.name; email = input.email; employeeId = input.employeeId; department = input.department; role = input.role; phone = input.phone });
        #ok(());
      };
    };
  };

  public func deleteFaculty(
    faculty : Map.Map<FacultyId, Types.Faculty>,
    id : FacultyId,
  ) : Common.Result<(), Text> {
    switch (faculty.get(id)) {
      case (null) { #err("Faculty member not found") };
      case (?_) {
        faculty.remove(id);
        #ok(());
      };
    };
  };
};
