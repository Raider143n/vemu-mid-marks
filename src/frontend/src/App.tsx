import { RouterProvider, createRouter } from "@tanstack/react-router";
import { Route as rootRoute } from "./routes/__root";
import { Route as ApprovalsRoute } from "./routes/approvals";
import { Route as DashboardRoute } from "./routes/dashboard";
import { Route as FacultyRoute } from "./routes/faculty";
import { Route as LoginRoute } from "./routes/index";
import { Route as MarksRoute } from "./routes/marks";
import { Route as MyMarksRoute } from "./routes/my-marks";
import { Route as ReportsRoute } from "./routes/reports";
import { Route as StudentsRoute } from "./routes/students";
import { Route as SubjectsRoute } from "./routes/subjects";

const routeTree = rootRoute.addChildren([
  LoginRoute,
  DashboardRoute,
  StudentsRoute,
  FacultyRoute,
  SubjectsRoute,
  MarksRoute,
  ApprovalsRoute,
  MyMarksRoute,
  ReportsRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
