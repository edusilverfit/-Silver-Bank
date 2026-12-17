import "./App.css";

import { useState } from "react";

import Dashboard from "./pages/Dashboard";
import ForgotPassword from "./pages/ForgotPassword";
import LandingPage from "./pages/LandingPage";
import Login from "./pages/login";
import Register from "./pages/register";
import ResetPassword from "./pages/ResetPassword";
import { useBrowserNavigation } from "./hooks/useBrowserNavigation";

function App() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("silver_token"),
  );
  const { currentPath, navigate } = useBrowserNavigation();

  function handleLogin(newToken: string) {
    localStorage.setItem("silver_token", newToken);
    setToken(newToken);
    navigate("/");
  }

  function handleLogout() {
    localStorage.removeItem("silver_token");
    setToken(null);
    navigate("/");
  }

  if (currentPath === "/reset-password") {
    return <ResetPassword onBack={() => navigate("/login")} />;
  }

  if (currentPath === "/forgot-password") {
    return <ForgotPassword onBack={() => navigate("/login")} />;
  }

  if (currentPath === "/register") {
    return (
      <Register
        onBack={() => navigate("/")}
        onSuccess={() => navigate("/login")}
      />
    );
  }

  if (token) {
    return <Dashboard onLogout={handleLogout} />;
  }

  if (currentPath === "/login") {
    return (
      <Login
        onLogin={handleLogin}
        onForgotPassword={() => navigate("/forgot-password")}
        onRegister={() => navigate("/register")}
      />
    );
  }

  return (
    <LandingPage
      onLogin={() => navigate("/login")}
      onRegister={() => navigate("/register")}
    />
  );
}

export default App;
