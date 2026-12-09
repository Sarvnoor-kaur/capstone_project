import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";

import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import MoodPage from "./pages/MoodPage";
import ResourcesPage from "./pages/ResourcesPage";
import SupportPage from "./pages/SupportPage";
import CounselorDashboardPage from "./pages/CounselorDashboardPage";
import AIChatPage from "./pages/AIChatPage";
import StudentProfilePage from "./pages/StudentProfilePage";
import ConsentManagementPage from "./pages/ConsentManagementPage";
import PrivacySettingsPage from "./pages/PrivacySettingsPage";
import AssessmentsPage from "./pages/AssessmentsPage";
import AssessmentInstructionsPage from "./pages/AssessmentInstructionsPage";
import TakeAssessmentPage from "./pages/TakeAssessmentPage";
import AssessmentResultPage from "./pages/AssessmentResultPage";
import AssessmentHistoryPage from "./pages/AssessmentHistoryPage";
import BreathingExercisePage from "./pages/BreathingExercisePage";
import AnalyticsPage from "./pages/AnalyticsPage";
import JournalPage from "./pages/JournalPage";
import WellnessPlanPage from "./pages/WellnessPlanPage";
import FaqPage from "./pages/FaqPage";

import PremiumLayout from "./components/layout/PremiumLayout";
import ErrorBoundary from "./components/ErrorBoundary";

import "./App.css";
import "./styles/premium-base.css";
import "./styles/mentovya.css";
// The design system loads last so it is the final word on shared styles.
import "./styles/theme.css";

// Protected route wrapper
const getRoleHome = (role) => {
  if (role === "counselor") return "/admin";
  if (role === "student") return "/dashboard";
  return "/login";
};

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHome(user.role)} replace />;
  }

  // Keyed by path so an error on one page clears when the user navigates away.
  return (
    <PremiumLayout>
      <ErrorBoundary key={location.pathname}>{children}</ErrorBoundary>
    </PremiumLayout>
  );
};

// Public route wrapper (redirects to dashboard if logged in)
const PublicRoute = ({ children }) => {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return children;
};

// Accessible to everyone; wraps with PremiumLayout when signed in.
const AdaptiveFaqRoute = () => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (user) {
    return (
      <PremiumLayout>
        <ErrorBoundary key={location.pathname}>
          <FaqPage isEmbedded />
        </ErrorBoundary>
      </PremiumLayout>
    );
  }

  return <FaqPage isEmbedded={false} />;
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <div className="app-container">
            <Routes>
              {/* Public routes */}
              <Route
                path="/"
                element={
                  <PublicRoute>
                    <LandingPage />
                  </PublicRoute>
                }
              />
              <Route
                path="/login"
                element={
                  <PublicRoute>
                    <LoginPage />
                  </PublicRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicRoute>
                    <RegisterPage />
                  </PublicRoute>
                }
              />
              <Route path="/faq" element={<AdaptiveFaqRoute />} />

              {/* Protected routes with premium wellness layout */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/wellness-plan"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <WellnessPlanPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/mood"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <MoodPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/breathing"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <BreathingExercisePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/analytics"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <AnalyticsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/journal"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <JournalPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/resources"
                element={
                  <ProtectedRoute>
                    <ResourcesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/support"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <SupportPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ai-chat"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <AIChatPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={["counselor"]}>
                    <CounselorDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <StudentProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/consent"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <ConsentManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/privacy"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <PrivacySettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assessments"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <AssessmentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assessments/:assessmentId/instructions"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <AssessmentInstructionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assessments/:assessmentId/take"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <TakeAssessmentPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assessments/results/:resultId"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <AssessmentResultPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assessments/history"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <AssessmentHistoryPage />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </div>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
