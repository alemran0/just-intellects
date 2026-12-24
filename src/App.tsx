import React, { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Layout } from "./components/Layout";
import { PlannerProvider } from "./context/PlannerContext";
import { CampusPage } from "./pages/CampusPage";
import { DepartmentDetailPage } from "./pages/DepartmentDetailPage";
import { DepartmentsPage } from "./pages/DepartmentsPage";
import { DomainsPage } from "./pages/DomainsPage";
import { FacultyDetailPage } from "./pages/FacultyDetailPage";
import { FacultyPage } from "./pages/FacultyPage";
import { GapsPage } from "./pages/GapsPage";
import { HomePage } from "./pages/HomePage";
import { PapersPage } from "./pages/PapersPage";
import { PlannerPage } from "./pages/PlannerPage";

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
};

export function App() {
  return (
    <BrowserRouter>
      <PlannerProvider>
        <ScrollToTop />
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/faculty" element={<FacultyPage />} />
            <Route path="/faculty/:username" element={<FacultyDetailPage />} />
            <Route path="/papers" element={<PapersPage />} />
            <Route path="/domains" element={<DomainsPage />} />
            <Route path="/gaps" element={<GapsPage />} />
            <Route path="/departments" element={<DepartmentsPage />} />
            <Route path="/departments/:slug" element={<DepartmentDetailPage />} />
            <Route path="/campus" element={<CampusPage />} />
            <Route path="/planner" element={<PlannerPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Layout>
      </PlannerProvider>
    </BrowserRouter>
  );
}

export default App;
