import Types "../types/marks-management";
import Common "../types/common";
import Map "mo:core/Map";
import Set "mo:core/Set";
import Time "mo:core/Time";
import Runtime "mo:core/Runtime";

module {
  public type StudentId = Common.StudentId;
  public type SubjectId = Common.SubjectId;
  public type DepartmentId = Common.DepartmentId;
  public type FacultyId = Common.FacultyId;

  // ---- Counter helpers ----

  public func nextId(counter : { var value : Nat }) : Nat {
    let id = counter.value;
    counter.value += 1;
    id;
  };

  public func marksKey(
    studentId : StudentId,
    subjectId : SubjectId,
    midType : Types.MidType,
  ) : Text {
    let midStr = switch (midType) { case (#Mid1) "mid1"; case (#Mid2) "mid2" };
    studentId.toText() # "-" # subjectId.toText() # "-" # midStr;
  };

  // ---- Department logic ----

  public func addDepartment(
    departments : Map.Map<DepartmentId, Types.Department>,
    counter : { var value : Nat },
    input : Types.DepartmentInput,
  ) : Common.Result<DepartmentId, Text> {
    let id = nextId(counter);
    departments.add(id, { id; name = input.name; code = input.code });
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
    subjects.add(id, {
      id;
      name = input.name;
      code = input.code;
      departmentId = input.departmentId;
      maxMarks = input.maxMarks;
    });
    #ok(id);
  };

  public func updateSubject(
    subjects : Map.Map<SubjectId, Types.Subject>,
    id : SubjectId,
    input : Types.SubjectInput,
  ) : Common.Result<(), Text> {
    switch (subjects.get(id)) {
      case null { #err("Subject not found") };
      case (?existing) {
        subjects.add(id, { existing with
          name = input.name;
          code = input.code;
          departmentId = input.departmentId;
          maxMarks = input.maxMarks;
        });
        #ok(());
      };
    };
  };

  public func deleteSubject(
    subjects : Map.Map<SubjectId, Types.Subject>,
    id : SubjectId,
  ) : Common.Result<(), Text> {
    switch (subjects.get(id)) {
      case null { #err("Subject not found") };
      case (?_) { subjects.remove(id); #ok(()) };
    };
  };

  /// Returns all subjects when departmentId is null, filtered otherwise.
  public func getSubjects(
    subjects : Map.Map<SubjectId, Types.Subject>,
    departmentId : ?DepartmentId,
  ) : [Types.Subject] {
    switch (departmentId) {
      case null { subjects.values().toArray() };
      case (?deptId) {
        subjects.values().filter(func(s) { s.departmentId == deptId }).toArray();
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
    students.add(id, {
      id;
      rollNumber = input.rollNumber;
      name = input.name;
      departmentId = input.departmentId;
      semester = input.semester;
      section = input.section;
      userId = input.userId;
    });
    #ok(id);
  };

  public func updateStudent(
    students : Map.Map<StudentId, Types.Student>,
    id : StudentId,
    input : Types.StudentInput,
  ) : Common.Result<(), Text> {
    switch (students.get(id)) {
      case null { #err("Student not found") };
      case (?existing) {
        students.add(id, { existing with
          rollNumber = input.rollNumber;
          name = input.name;
          departmentId = input.departmentId;
          semester = input.semester;
          section = input.section;
          userId = input.userId;
        });
        #ok(());
      };
    };
  };

  public func deleteStudent(
    students : Map.Map<StudentId, Types.Student>,
    id : StudentId,
  ) : Common.Result<(), Text> {
    switch (students.get(id)) {
      case null { #err("Student not found") };
      case (?_) { students.remove(id); #ok(()) };
    };
  };

  public func getStudents(
    students : Map.Map<StudentId, Types.Student>,
    departmentId : ?DepartmentId,
    semester : ?Nat,
    section : ?Text,
  ) : [Types.Student] {
    students.values().filter(func(s) {
      let deptMatch = switch (departmentId) { case null true; case (?d) s.departmentId == d };
      let semMatch  = switch (semester)     { case null true; case (?sem) s.semester == sem };
      let secMatch  = switch (section)      { case null true; case (?sec) s.section == sec };
      deptMatch and semMatch and secMatch;
    }).toArray();
  };

  // ---- Marks logic ----

  /// Validates all sub-field maxima and saves/updates a marks entry.
  /// Q1a+Q1b <= 6, Q2a+Q2b <= 6, Q3a+Q3b <= 6; des30 <= 30; des15 <= 15; sha10 <= 10; asg5 <= 5.
  /// Locked (Approved) entries cannot be overwritten.
  public func saveMarksEntry(
    marksEntries : Map.Map<Text, Types.MarksEntry>,
    input : Types.MarksEntryInput,
    caller : Principal,
  ) : Common.Result<(), Text> {
    let qm = input.questionMarks;
    let dm = input.descriptiveMarks;
    if (qm.q1a + qm.q1b > 6)  return #err("Q1a + Q1b must not exceed 6");
    if (qm.q2a + qm.q2b > 6)  return #err("Q2a + Q2b must not exceed 6");
    if (qm.q3a + qm.q3b > 6)  return #err("Q3a + Q3b must not exceed 6");
    if (dm.des30 > 30)         return #err("DES 30M cannot exceed 30");
    if (dm.des15 > 15)         return #err("DES 15M cannot exceed 15");
    if (dm.sha10 > 10)         return #err("SHA 10M cannot exceed 10");
    if (dm.asg5  > 5)          return #err("ASG 5M cannot exceed 5");
    let totalMarks = qm.q1a + qm.q1b + qm.q2a + qm.q2b + qm.q3a + qm.q3b
                   + dm.des30 + dm.des15 + dm.sha10 + dm.asg5;
    if (totalMarks > 25) return #err("Total marks per mid cannot exceed 25");
    let key = marksKey(input.studentId, input.subjectId, input.midType);
    switch (marksEntries.get(key)) {
      case (?existing) {
        switch (existing.submissionStatus) {
          case (#Approved) { return #err("Marks are locked and cannot be edited") };
          case _ {};
        };
        let now = Time.now();
        marksEntries.add(key, { existing with
          questionMarks    = input.questionMarks;
          descriptiveMarks = input.descriptiveMarks;
          totalMarks;
          submissionStatus = #Draft;
          rejectionReason  = null;
          submittedBy      = caller;
          approvedBy       = null;
          lockedAt         = null;
          updatedAt        = now;
        });
      };
      case null {
        let now = Time.now();
        marksEntries.add(key, {
          studentId        = input.studentId;
          subjectId        = input.subjectId;
          midType          = input.midType;
          questionMarks    = input.questionMarks;
          descriptiveMarks = input.descriptiveMarks;
          totalMarks;
          submissionStatus = #Draft;
          rejectionReason  = null;
          submittedBy      = caller;
          approvedBy       = null;
          lockedAt         = null;
          createdAt        = now;
          updatedAt        = now;
        });
      };
    };
    #ok(());
  };

  public func getMarksEntries(
    marksEntries : Map.Map<Text, Types.MarksEntry>,
    students : Map.Map<StudentId, Types.Student>,
    subjectId : SubjectId,
    midType : Types.MidType,
    departmentId : ?DepartmentId,
    semester : ?Nat,
    section : ?Text,
  ) : [Types.MarksEntry] {
    marksEntries.values().filter(func(entry) {
      if (entry.subjectId != subjectId) return false;
      let midMatch = switch (midType) {
        case (#Mid1) { switch (entry.midType) { case (#Mid1) true; case _ false } };
        case (#Mid2) { switch (entry.midType) { case (#Mid2) true; case _ false } };
      };
      if (not midMatch) return false;
      switch (students.get(entry.studentId)) {
        case null { false };
        case (?student) {
          let deptMatch = switch (departmentId) { case null true; case (?d) student.departmentId == d };
          let semMatch  = switch (semester)     { case null true; case (?sem) student.semester == sem };
          let secMatch  = switch (section)      { case null true; case (?sec) student.section == sec };
          deptMatch and semMatch and secMatch;
        };
      };
    }).toArray();
  };

  public func submitMarksForApproval(
    marksEntries : Map.Map<Text, Types.MarksEntry>,
    students : Map.Map<StudentId, Types.Student>,
    subjectId : SubjectId,
    midType : Types.MidType,
    section : Text,
    caller : Principal,
  ) : Common.Result<(), Text> {
    var count = 0;
    for ((key, entry) in marksEntries.entries()) {
      if (entry.subjectId == subjectId) {
        let midMatch = switch (midType) {
          case (#Mid1) { switch (entry.midType) { case (#Mid1) true; case _ false } };
          case (#Mid2) { switch (entry.midType) { case (#Mid2) true; case _ false } };
        };
        if (midMatch) {
          switch (students.get(entry.studentId)) {
            case (?student) {
              if (student.section == section) {
                switch (entry.submissionStatus) {
                  case (#Draft) {
                    let now = Time.now();
                    marksEntries.add(key, { entry with
                      submissionStatus = #Submitted;
                      submittedBy      = caller;
                      updatedAt        = now;
                    });
                    count += 1;
                  };
                  case _ {};
                };
              };
            };
            case null {};
          };
        };
      };
    };
    if (count == 0) { #err("No draft entries found for this subject/mid/section") } else { #ok(()) };
  };

  public func approveMarks(
    marksEntries : Map.Map<Text, Types.MarksEntry>,
    students : Map.Map<StudentId, Types.Student>,
    subjectId : SubjectId,
    midType : Types.MidType,
    section : Text,
    caller : Principal,
  ) : Common.Result<(), Text> {
    var count = 0;
    for ((key, entry) in marksEntries.entries()) {
      if (entry.subjectId == subjectId) {
        let midMatch = switch (midType) {
          case (#Mid1) { switch (entry.midType) { case (#Mid1) true; case _ false } };
          case (#Mid2) { switch (entry.midType) { case (#Mid2) true; case _ false } };
        };
        if (midMatch) {
          switch (students.get(entry.studentId)) {
            case (?student) {
              if (student.section == section) {
                switch (entry.submissionStatus) {
                  case (#Submitted) {
                    let now = Time.now();
                    marksEntries.add(key, { entry with
                      submissionStatus = #Approved;
                      approvedBy       = ?caller;
                      lockedAt         = ?now;
                      updatedAt        = now;
                    });
                    count += 1;
                  };
                  case _ {};
                };
              };
            };
            case null {};
          };
        };
      };
    };
    if (count == 0) { #err("No submitted entries found for this subject/mid/section") } else { #ok(()) };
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
    var count = 0;
    for ((key, entry) in marksEntries.entries()) {
      if (entry.subjectId == subjectId) {
        let midMatch = switch (midType) {
          case (#Mid1) { switch (entry.midType) { case (#Mid1) true; case _ false } };
          case (#Mid2) { switch (entry.midType) { case (#Mid2) true; case _ false } };
        };
        if (midMatch) {
          switch (students.get(entry.studentId)) {
            case (?student) {
              if (student.section == section) {
                switch (entry.submissionStatus) {
                  case (#Submitted) {
                    let now = Time.now();
                    marksEntries.add(key, { entry with
                      submissionStatus = #Rejected;
                      rejectionReason  = ?reason;
                      updatedAt        = now;
                    });
                    count += 1;
                  };
                  case _ {};
                };
              };
            };
            case null {};
          };
        };
      };
    };
    if (count == 0) { #err("No submitted entries found for this subject/mid/section") } else { #ok(()) };
  };

  public func getPendingApprovals(
    marksEntries : Map.Map<Text, Types.MarksEntry>,
    subjects : Map.Map<SubjectId, Types.Subject>,
    students : Map.Map<StudentId, Types.Student>,
  ) : [Types.SubmissionSummary] {
    // Group submitted entries by (subjectId, midType, section, submittedBy)
    let groupMap = Map.empty<Text, Types.SubmissionSummary>();
    for ((_, entry) in marksEntries.entries()) {
      switch (entry.submissionStatus) {
        case (#Submitted) {
          switch (students.get(entry.studentId)) {
            case null {};
            case (?student) {
              let midStr = switch (entry.midType) { case (#Mid1) "mid1"; case (#Mid2) "mid2" };
              let subjectName = switch (subjects.get(entry.subjectId)) { case null ""; case (?s) s.name };
              let groupKey = entry.subjectId.toText() # "-" # midStr # "-" # student.section # "-" # entry.submittedBy.toText();
              switch (groupMap.get(groupKey)) {
                case null {
                  groupMap.add(groupKey, {
                    subjectId     = entry.subjectId;
                    subjectName;
                    section       = student.section;
                    midType       = entry.midType;
                    submittedBy   = entry.submittedBy;
                    totalStudents = 1;
                    submittedAt   = entry.updatedAt;
                  });
                };
                case (?summary) {
                  groupMap.add(groupKey, { summary with totalStudents = summary.totalStudents + 1 });
                };
              };
            };
          };
        };
        case _ {};
      };
    };
    groupMap.values().toArray();
  };

  // ---- Final marks computation ----

  /// 80% of best mid + 20% of other mid, rounded to nearest integer.
  public func computeFinalMarks(mid1Total : Nat, mid2Total : Nat) : Nat {
    let best  = if (mid1Total >= mid2Total) mid1Total else mid2Total;
    let other = if (mid1Total >= mid2Total) mid2Total else mid1Total;
    // Multiply by 100 first to avoid fractional loss, then round
    let scaled = best * 80 + other * 20;
    (scaled + 50) / 100;
  };

  public func getStudentMarks(
    marksEntries : Map.Map<Text, Types.MarksEntry>,
    subjects : Map.Map<SubjectId, Types.Subject>,
    studentId : StudentId,
  ) : [Types.StudentMarksView] {
    // Collect unique subjects this student has marks for
    let subjectIdSet = Set.empty<SubjectId>();
    for ((_, entry) in marksEntries.entries()) {
      if (entry.studentId == studentId) {
        subjectIdSet.add(entry.subjectId);
      };
    };
    subjectIdSet.values().map<SubjectId, Types.StudentMarksView>(func(subjectId) {
      let subjectName = switch (subjects.get(subjectId)) { case null ""; case (?s) s.name };
      let mid1Key = marksKey(studentId, subjectId, #Mid1);
      let mid2Key = marksKey(studentId, subjectId, #Mid2);
      let mid1 = marksEntries.get(mid1Key);
      let mid2 = marksEntries.get(mid2Key);
      let finalMarks : ?Types.FinalMarks = switch (mid1, mid2) {
        case (?m1, ?m2) {
          ?{
            studentId;
            subjectId;
            mid1Total = m1.totalMarks;
            mid2Total = m2.totalMarks;
            finalMark = computeFinalMarks(m1.totalMarks, m2.totalMarks);
          };
        };
        case _ { null };
      };
      { subjectId; subjectName; mid1; mid2; finalMarks };
    }).toArray();
  };

  public func getClassReport(
    marksEntries : Map.Map<Text, Types.MarksEntry>,
    subjects : Map.Map<SubjectId, Types.Subject>,
    students : Map.Map<StudentId, Types.Student>,
    subjectId : SubjectId,
    section : Text,
  ) : Types.ClassReport {
    let subject = switch (subjects.get(subjectId)) {
      case null { Runtime.trap("Subject not found") };
      case (?s) { s };
    };
    let sectionStudents = students.values().filter(func(s) { s.section == section }).toArray();
    var passCount   = 0;
    var failCount   = 0;
    var totalFinal  = 0;
    let entries = sectionStudents.map(func(student) {
      let mid1Key   = marksKey(student.id, subjectId, #Mid1);
      let mid2Key   = marksKey(student.id, subjectId, #Mid2);
      let mid1Entry = marksEntries.get(mid1Key);
      let mid2Entry = marksEntries.get(mid2Key);
      let finalMarks : ?Types.FinalMarks = switch (mid1Entry, mid2Entry) {
        case (?m1, ?m2) {
          let fm = computeFinalMarks(m1.totalMarks, m2.totalMarks);
          if (fm >= 16) { passCount += 1 } else { failCount += 1 };
          totalFinal += fm;
          ?{ studentId = student.id; subjectId; mid1Total = m1.totalMarks; mid2Total = m2.totalMarks; finalMark = fm };
        };
        case _ { null };
      };
      { student; mid1Entry; mid2Entry; finalMarks };
    });
    let total       = passCount + failCount;
    let averageMark = if (total == 0) 0 else totalFinal / total;
    { subject; section; entries; passCount; failCount; averageMark };
  };

  public func getAnalytics(
    students : Map.Map<StudentId, Types.Student>,
    subjects : Map.Map<SubjectId, Types.Subject>,
    departments : Map.Map<DepartmentId, Types.Department>,
    marksEntries : Map.Map<Text, Types.MarksEntry>,
  ) : Types.AnalyticsSummary {
    let totalStudents    = students.size();
    let totalSubjects    = subjects.size();
    let totalDepartments = departments.size();
    var pendingApprovals    = 0;
    var approvedSubmissions = 0;
    for ((_, entry) in marksEntries.entries()) {
      switch (entry.submissionStatus) {
        case (#Submitted) { pendingApprovals    += 1 };
        case (#Approved)  { approvedSubmissions += 1 };
        case _ {};
      };
    };
    // Compute pass rate across all (student, subject) pairs where both mids exist
    let pairsSeen = Set.empty<Text>();
    var passCount  = 0;
    var finalCount = 0;
    for ((_, entry) in marksEntries.entries()) {
      let pairKey = entry.studentId.toText() # "-" # entry.subjectId.toText();
      if (not pairsSeen.contains(pairKey)) {
        let mid1Key = marksKey(entry.studentId, entry.subjectId, #Mid1);
        let mid2Key = marksKey(entry.studentId, entry.subjectId, #Mid2);
        switch (marksEntries.get(mid1Key), marksEntries.get(mid2Key)) {
          case (?m1, ?m2) {
            pairsSeen.add(pairKey);
            finalCount += 1;
            if (computeFinalMarks(m1.totalMarks, m2.totalMarks) >= 16) passCount += 1;
          };
          case _ {};
        };
      };
    };
    let overallPassRate = if (finalCount == 0) 0 else (passCount * 100) / finalCount;
    { totalStudents; totalSubjects; totalDepartments; pendingApprovals; approvedSubmissions; overallPassRate };
  };

  // ---- User logic ----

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
      case null {
        users.add(caller, { principal = caller; username; role; name; departmentId });
        #ok(());
      };
    };
  };

  public func getMyProfile(
    users : Map.Map<Principal, Types.User>,
    caller : Principal,
  ) : ?Types.UserProfile {
    switch (users.get(caller)) {
      case null { null };
      case (?u) {
        ?{ principal = u.principal; username = u.username; role = u.role; name = u.name; departmentId = u.departmentId };
      };
    };
  };

  // ---- Faculty logic ----

  public func addFaculty(
    faculty : Map.Map<FacultyId, Types.Faculty>,
    counter : { var value : Nat },
    input : Types.FacultyInput,
  ) : Common.Result<FacultyId, Text> {
    let id = nextId(counter);
    faculty.add(id, {
      id;
      name = input.name;
      email = input.email;
      employeeId = input.employeeId;
      department = input.department;
      role = input.role;
      phone = input.phone;
      createdAt = Time.now();
    });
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
      case null { #err("Faculty not found") };
      case (?existing) {
        faculty.add(id, { existing with
          name = input.name;
          email = input.email;
          employeeId = input.employeeId;
          department = input.department;
          role = input.role;
          phone = input.phone;
        });
        #ok(());
      };
    };
  };

  public func deleteFaculty(
    faculty : Map.Map<FacultyId, Types.Faculty>,
    id : FacultyId,
  ) : Common.Result<(), Text> {
    switch (faculty.get(id)) {
      case null { #err("Faculty not found") };
      case (?_) { faculty.remove(id); #ok(()) };
    };
  };
};
