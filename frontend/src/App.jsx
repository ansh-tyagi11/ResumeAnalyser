import { useState } from "react";
import { Routes, Route, useLocation } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import Login from "./pages/login";
import SignUp from "./pages/SignUp";
import ForgotPassword from "./pages/ForgotPassword";
import Home from "./pages/Home";
import About from "./pages/About";

import Settings from "./pages/(protected)/Settings";
import Profile from "./pages/(protected)/Profile";
import Dashboard from "./pages/(protected)/Dashboard";
import Resumes from "./pages/(protected)/Resumes";
import History from "./pages/(protected)/History";
import ResumeAnalysis from "./pages/(protected)/ResumeAnalysis";
import JobMatch from "./pages/(protected)/JobMatch";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Sidebar from "./components/Sidebar";
import UserNavbar from "./components/UserNavbar";

import { useAuth } from "./context/AuthProvider";
import ProtectedRoutes from "./components/ProtectedRoutes";
import GuestRoutes from "./components/GuestRoutes";
import { Toaster } from 'sileo';

function App() {
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuth();
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000,
        gcTime: 10 * 60 * 1000,
      }
    }
  }));

  const isAuthPage = ["/login", "/signup", "/forgot-password", "/reset-password"].includes(pathname);
  const isPublicPage = pathname === "/" || pathname === "/about";

  const showNavbar = !isAuthPage;
  const showSidebar = isAuthenticated && !isAuthPage && !isPublicPage;
  const showFooter = isPublicPage;

  return (
    <QueryClientProvider client={queryClient}>
      <>
        <Toaster position="top-right" />
        {showNavbar && (
          isAuthenticated && !isPublicPage ? <UserNavbar /> : <Navbar />
        )}
        {showSidebar && <Sidebar />}

        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />

          <Route element={<GuestRoutes />}>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ForgotPassword />} />
          </Route>

          <Route element={<ProtectedRoutes />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/my-resumes" element={<Resumes />} />
            <Route path="/history" element={<History />} />
            <Route path="/resume-analysis" element={<ResumeAnalysis />} />
            <Route path="/resume-analysis/:resumeId" element={<ResumeAnalysis />} />
            <Route path="/job-match" element={<JobMatch />} />
          </Route>
        </Routes>

        {showFooter && <Footer />}
      </>
    </QueryClientProvider>
  );
}

export default App
