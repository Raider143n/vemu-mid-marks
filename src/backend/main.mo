import Map "mo:core/Map";
import Principal "mo:core/Principal";
import AccessControl "mo:caffeineai-authorization/access-control";
import MixinAuthorization "mo:caffeineai-authorization/MixinAuthorization";
import Types "types/marks-management";
import Common "types/common";
import Lib "lib/marks-management";
import MarksManagementApi "mixins/marks-management-api";

actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  let users = Map.empty<Principal, Types.User>();
  let departments = Map.empty<Common.DepartmentId, Types.Department>();
  let subjects = Map.empty<Common.SubjectId, Types.Subject>();
  let students = Map.empty<Common.StudentId, Types.Student>();
  let marksEntries = Map.empty<Text, Types.MarksEntry>();
  let faculty = Map.empty<Common.FacultyId, Types.Faculty>();

  let deptCounter = { var value : Nat = 0 };
  let subjectCounter = { var value : Nat = 0 };
  let studentCounter = { var value : Nat = 0 };
  let facultyCounter = { var value : Nat = 0 };

  include MarksManagementApi(
    accessControlState,
    users,
    departments,
    subjects,
    students,
    marksEntries,
    faculty,
    deptCounter,
    subjectCounter,
    studentCounter,
    facultyCounter,
  );

  // ---- Sample data initialization ----
  // Only seeds when state is empty (first deploy)
  if (departments.size() == 0) {
    // Add departments
    let csItResult = Lib.addDepartment(departments, deptCounter, { name = "Computer Science & Information Technology"; code = "CS-IT" });
    let cseAiResult = Lib.addDepartment(departments, deptCounter, { name = "Computer Science & Engineering - AI"; code = "CSE-AI" });
    let eeeResult = Lib.addDepartment(departments, deptCounter, { name = "Electrical & Electronics Engineering"; code = "EEE" });
    let cseAResult = Lib.addDepartment(departments, deptCounter, { name = "Computer Science & Engineering - A"; code = "CSE-A" });
    let cseBResult = Lib.addDepartment(departments, deptCounter, { name = "Computer Science & Engineering - B"; code = "CSE-B" });
    let cseCResult = Lib.addDepartment(departments, deptCounter, { name = "Computer Science & Engineering - C"; code = "CSE-C" });
    let cseDResult = Lib.addDepartment(departments, deptCounter, { name = "Computer Science & Engineering - D"; code = "CSE-D" });
    let eceResult = Lib.addDepartment(departments, deptCounter, { name = "Electronics & Communication Engineering"; code = "ECE" });
    let mechResult = Lib.addDepartment(departments, deptCounter, { name = "Mechanical Engineering"; code = "MECH" });

    let csItDeptId : Common.DepartmentId = switch (csItResult) { case (#ok(id)) id; case (#err(_)) 0 };
    let cseAiDeptId : Common.DepartmentId = switch (cseAiResult) { case (#ok(id)) id; case (#err(_)) 1 };
    let eeeDeptId : Common.DepartmentId = switch (eeeResult) { case (#ok(id)) id; case (#err(_)) 2 };
    let cseADeptId : Common.DepartmentId = switch (cseAResult) { case (#ok(id)) id; case (#err(_)) 3 };
    let cseBDeptId : Common.DepartmentId = switch (cseBResult) { case (#ok(id)) id; case (#err(_)) 4 };
    let cseCDeptId : Common.DepartmentId = switch (cseCResult) { case (#ok(id)) id; case (#err(_)) 5 };
    let cseDDeptId : Common.DepartmentId = switch (cseDResult) { case (#ok(id)) id; case (#err(_)) 6 };
    let eceDeptId : Common.DepartmentId = switch (eceResult) { case (#ok(id)) id; case (#err(_)) 7 };
    let mechDeptId : Common.DepartmentId = switch (mechResult) { case (#ok(id)) id; case (#err(_)) 8 };

    // Suppress unused variable warnings
    ignore csItDeptId; ignore cseAiDeptId; ignore eeeDeptId; ignore cseBDeptId; ignore cseCDeptId; ignore cseDDeptId; ignore mechDeptId;

    // Use CSE-A as the primary CSE department for seeding subjects and students
    let cseDeptId : Common.DepartmentId = cseADeptId;

    // Add subjects: 3 per department
    ignore Lib.addSubject(subjects, subjectCounter, { name = "Data Structures"; code = "CS301"; departmentId = cseDeptId; maxMarks = 30 });
    ignore Lib.addSubject(subjects, subjectCounter, { name = "Operating Systems"; code = "CS302"; departmentId = cseDeptId; maxMarks = 30 });
    ignore Lib.addSubject(subjects, subjectCounter, { name = "Database Management"; code = "CS303"; departmentId = cseDeptId; maxMarks = 30 });

    ignore Lib.addSubject(subjects, subjectCounter, { name = "Digital Electronics"; code = "EC301"; departmentId = eceDeptId; maxMarks = 30 });
    ignore Lib.addSubject(subjects, subjectCounter, { name = "Signals & Systems"; code = "EC302"; departmentId = eceDeptId; maxMarks = 30 });
    ignore Lib.addSubject(subjects, subjectCounter, { name = "Microprocessors"; code = "EC303"; departmentId = eceDeptId; maxMarks = 30 });

    ignore Lib.addSubject(subjects, subjectCounter, { name = "Web Technologies"; code = "IT301"; departmentId = eceDeptId; maxMarks = 30 });
    ignore Lib.addSubject(subjects, subjectCounter, { name = "Software Engineering"; code = "IT302"; departmentId = eceDeptId; maxMarks = 30 });
    ignore Lib.addSubject(subjects, subjectCounter, { name = "Network Security"; code = "IT303"; departmentId = eceDeptId; maxMarks = 30 });

    // Add students: 5 CSE students, semester 3, Section A
    let anonPrincipal = Principal.anonymous();
    ignore Lib.addStudent(students, studentCounter, { rollNumber = "CSE001"; name = "Arjun Sharma"; departmentId = cseDeptId; semester = 3; section = "Section A"; userId = anonPrincipal });
    ignore Lib.addStudent(students, studentCounter, { rollNumber = "CSE002"; name = "Priya Reddy"; departmentId = cseDeptId; semester = 3; section = "Section A"; userId = anonPrincipal });
    ignore Lib.addStudent(students, studentCounter, { rollNumber = "CSE003"; name = "Ravi Kumar"; departmentId = cseDeptId; semester = 3; section = "Section A"; userId = anonPrincipal });
    ignore Lib.addStudent(students, studentCounter, { rollNumber = "CSE004"; name = "Anitha Devi"; departmentId = cseDeptId; semester = 3; section = "Section A"; userId = anonPrincipal });
    ignore Lib.addStudent(students, studentCounter, { rollNumber = "CSE005"; name = "Suresh Babu"; departmentId = cseDeptId; semester = 3; section = "Section A"; userId = anonPrincipal });

    // Add sample faculty members
    ignore Lib.addFaculty(faculty, facultyCounter, { name = "Dr. K. Venkata Rao"; email = "kvrao@vemu.ac.in"; employeeId = "EMP001"; department = "Computer Science & Engineering - A"; role = "ClassTeacher"; phone = "9876543210" });
    ignore Lib.addFaculty(faculty, facultyCounter, { name = "Prof. S. Lakshmi"; email = "slakshmi@vemu.ac.in"; employeeId = "EMP002"; department = "Electronics & Communication Engineering"; role = "SubjectTeacher"; phone = "9876543211" });
    ignore Lib.addFaculty(faculty, facultyCounter, { name = "Dr. M. Prasad"; email = "mprasad@vemu.ac.in"; employeeId = "EMP003"; department = "Computer Science & Engineering - A"; role = "ClassTeacher"; phone = "9876543212" });

    // Add 1 demo user per role (using anonymous principal as placeholder — real users will login via Internet Identity)
    ignore Lib.registerUser(users, anonPrincipal, "hod_demo", "Dr. P. Kothakota (HOD)", #HOD, ?cseDeptId);
  };
};
