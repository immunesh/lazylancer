import React, { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import FreelancerOnboarding from "./pages/FreelancerOnboarding";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import Profile from "./pages/Profile";
import Bids from "./pages/Bids";
import { clearProfile, getProfile } from "./redux/slices/profileSlice";
import { clearPortfolio } from "./redux/slices/portfolioSlice";
import { logout } from "./redux/slices/authSlice";
import {
  setOnlineUsers,
  setUserOffline,
  setUserOnline,
} from "./redux/slices/chatSlice";
import { SESSION_EXPIRED } from "./utils/axios";
import socket from "./socket";
import { useDispatch, useSelector } from "react-redux";
import OAuthSuccess from "./pages/OAuthSuccess";
import { AnimatePresence } from "framer-motion";
import { SkeletonTheme } from "react-loading-skeleton";
import Security from "./pages/Security";
import ProfileLayout from "./pages/ProfileLayout";
import ScrollToTop from "./components/ScrollToTop";
import Footer from "./components/Footer";
import MessagesPanel from "./pages/MessagePanel";
import LoginModal from "./components/LoginModal";

function App() {
  const dispatch = useDispatch();

  const { mode } = useSelector((state) => state.theme);
  const token = useSelector((state) => state.auth.token);

  const signOut = useCallback(() => {
    dispatch(logout());
    dispatch(clearPortfolio());
    dispatch(clearProfile());
  }, [dispatch]);

  useEffect(() => {
    if (token) dispatch(getProfile());
  }, [dispatch, token]);

  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED, signOut);

    return () =>
      window.removeEventListener(SESSION_EXPIRED, signOut);
  }, [signOut]);

  useEffect(() => {
    if (!token) return;

    const handlers = {
      onlineUsers: (ids) => dispatch(setOnlineUsers(ids)),
      userOnline: (id) => dispatch(setUserOnline(id)),
      userOffline: (id) => dispatch(setUserOffline(id)),
    };

    Object.entries(handlers).forEach(([event, handler]) => {
      socket.on(event, handler);
    });

    socket.connect();

    return () => {
      Object.entries(handlers).forEach(([event, handler]) => {
        socket.off(event, handler);
      });

      socket.disconnect();
    };
  }, [dispatch, token]);

  useEffect(() => {
    const root = document.documentElement;

    if (mode === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [mode]);

  const [loginOpen, setLoginOpen] = useState(false);

  return (
    <BrowserRouter>
      <ScrollToTop />

      <Navbar
        onOpenLogin={() => setLoginOpen(true)}
        onLogout={signOut}
      />

      <SkeletonTheme
        baseColor="#1e293b"
        highlightColor="#334155"
      >
        <Routes>
          {/* Home */}
          <Route path="/" element={<Home />} />

          {/* Start Freelancing */}
          <Route
            path="/start-freelancing"
            element={<FreelancerOnboarding />}
          />

          {/* Authentication */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/oauth-success"
            element={<OAuthSuccess />}
          />

          {/* Protected Profile Routes */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfileLayout />
              </ProtectedRoute>
            }
          >
            <Route
              index
              element={<Navigate to="dashboard" replace />}
            />

            <Route
              path="dashboard"
              element={<Dashboard />}
            />

            <Route
              path="bids"
              element={<Bids />}
            />

            <Route
              path="account"
              element={<Profile />}
            />

            <Route
              path="security"
              element={<Security />}
            />

            <Route
              path="message"
              element={<MessagesPanel />}
            />
          </Route>

          {/* Unknown URL */}
          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </SkeletonTheme>

      <Footer />

      <AnimatePresence>
        {loginOpen && (
          <LoginModal
            onClose={() => setLoginOpen(false)}
          />
        )}
      </AnimatePresence>
    </BrowserRouter>
  );
}

export default App;