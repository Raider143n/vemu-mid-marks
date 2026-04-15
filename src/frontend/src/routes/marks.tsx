import MarksPage from "@/pages/MarksPage";
import { createRoute } from "@tanstack/react-router";
import { Route as rootRoute } from "./__root";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/marks",
  component: MarksPage,
});
