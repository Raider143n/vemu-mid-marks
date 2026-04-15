import StudentsPage from "@/pages/StudentsPage";
import { createRoute } from "@tanstack/react-router";
import { Route as rootRoute } from "./__root";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/students",
  component: StudentsPage,
});
