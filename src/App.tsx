import { Routes, Route, Navigate } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import MainLayout from "@/components/MainLayout";
import DashboardPage from "@/pages/DashboardPage";
import LearningPage from "@/pages/LearningPage";
import KnowledgePage from "@/pages/KnowledgePage";
import DigitalPage from "@/pages/DigitalPage";
import AssessmentPage from "@/pages/AssessmentPage";
import Login from "@/pages/Login";
import NotFound from "@/pages/NotFound";
import type { ReactNode } from "react";

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 text-sm">加载中...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="*" element={<NotFound />} />
      <Route path="/" element={<ProtectedRoute><MainLayout><DashboardPage /></MainLayout></ProtectedRoute>} />
      <Route path="/learning" element={<ProtectedRoute><MainLayout><LearningPage /></MainLayout></ProtectedRoute>} />
      <Route path="/knowledge" element={<ProtectedRoute><MainLayout><KnowledgePage /></MainLayout></ProtectedRoute>} />
      <Route path="/digital" element={<ProtectedRoute><MainLayout><DigitalPage /></MainLayout></ProtectedRoute>} />
      <Route path="/assessment" element={<ProtectedRoute><MainLayout><AssessmentPage /></MainLayout></ProtectedRoute>} />
    </Routes>
  );
}
