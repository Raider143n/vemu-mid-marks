module {
  public type UserId = Nat;
  public type StudentId = Nat;
  public type SubjectId = Nat;
  public type DepartmentId = Nat;
  public type FacultyId = Nat;
  public type Timestamp = Int;

  public type Result<T, E> = { #ok : T; #err : E };
};
