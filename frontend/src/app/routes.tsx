import { createBrowserRouter } from "react-router";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { Overview } from "./pages/Overview";
import { DeviceControl } from "./pages/DeviceControl";
import { Schedule } from "./pages/Schedule";
import { Statistics } from "./pages/Statistics";
import { Alerts } from "./pages/Alerts";
import { DeviceManagement } from "./pages/DeviceManagement";
import { AIDisease } from "./pages/AIDisease";
import { DiagnosisHistory } from "./pages/DiagnosisHistory";
import { UserManagement } from "./pages/UserManagement";
import { NotFound } from "./pages/NotFound";

export const router = createBrowserRouter([
  {
    path: "/login",
    Component: Login,
  },
  {
    path: "/",
    Component: Dashboard,
    children: [
      { index: true, Component: Overview },
      { path: "device-control", Component: DeviceControl },
      { path: "schedule", Component: Schedule },
      { path: "statistics", Component: Statistics },
      { path: "alerts", Component: Alerts },
      { path: "device-management", Component: DeviceManagement },
      { path: "ai-disease", Component: AIDisease },
      { path: "diagnosis-history", Component: DiagnosisHistory },
      { path: "user-management", Component: UserManagement },
    ],
  },
  {
    path: "*",
    Component: NotFound,
  },
]);
