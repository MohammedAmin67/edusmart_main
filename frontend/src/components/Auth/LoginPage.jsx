import React, { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Shield,
  GraduationCap,
  ChevronLeft,
  LogIn,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import authService from "../../services/authService";

const LoginPage = ({ onLogin, onBack, onGoToSignUp }) => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    role: "student",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const submittingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    const rememberedUser = localStorage.getItem("rememberedUser");
    if (rememberedUser) {
      try {
        const { email, role } = JSON.parse(rememberedUser);
        setFormData((prev) => ({
          ...prev,
          email: email || "",
          role: role || "student",
        }));
        setRememberMe(true);
      } catch (error) {
        console.error("Error loading remembered user:", error);
        localStorage.removeItem("rememberedUser");
      }
    }

    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRoleSelect = (role) => {
    setFormData((prev) => ({ ...prev, role }));
  };

  const performLogin = (user) => {
    const currentTime = new Date().getTime();

    // ✅ successful login clears global loggedOut flag
    localStorage.removeItem("loggedOut");

    // Tell UserContext where to persist user (local vs session)
    sessionStorage.setItem("auth_persist", rememberMe ? "local" : "session");

    try {
      localStorage.setItem(`lastLogin_${user.email}`, currentTime.toString());
    } catch {}

    if (rememberMe) {
      localStorage.setItem(
        "rememberedUser",
        JSON.stringify({
          email: user.email,
          role: user.role,
        }),
      );
    } else {
      localStorage.removeItem("rememberedUser");
    }

    toast.success(`Welcome back, ${user.name}!`);
    onLogin(user);

    setTimeout(() => {
      navigate(user.role === "faculty" ? "/faculty/dashboard" : "/dashboard");
    }, 50);
  };

  const handleSubmit = async (e) => {
    if (e?.type && e.type !== "submit") return;
    e.preventDefault();

    if (submittingRef.current || isLoading) return;
    submittingRef.current = true;

    const email = formData.email?.trim();
    const password = formData.password ?? "";
    const role = formData.role;

    try {
      if (!email || !password) {
        toast.error("Please fill in all fields");
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        toast.error("Please enter a valid email address");
        return;
      }

      if (password.length < 6) {
        toast.error("Password must be at least 6 characters");
        return;
      }

      setIsLoading(true);

      const response = await authService.login(
        { email, password, role, rememberMe },
        { rememberMe },
      );

      if (!response?.user) {
        toast.error("Login failed");
        return;
      }

      performLogin(response.user);
    } catch (error) {
      console.error("Login error:", error);
      toast.error(error?.msg || "Invalid email or password");
    } finally {
      if (mountedRef.current) setIsLoading(false);
      submittingRef.current = false;
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-8 items-center">
        {/* Left Side - Branding */}
        <motion.div
          className="hidden lg:block"
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-primary to-accent rounded-xl flex items-center justify-center">
                <GraduationCap className="w-7 h-7 text-white" />
              </div>
              <h1 className="text-3xl font-black text-foreground">EduSmart</h1>
            </div>

            <h2 className="text-4xl font-black text-foreground leading-tight">
              Welcome Back to Smart Learning
            </h2>

            <p className="text-lg text-muted-foreground">
              Sign in to continue your learning journey with AI-powered
              education.
            </p>

            <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 mt-6">
              <h3 className="font-bold text-foreground mb-2 flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                Secure Authentication
              </h3>
              <p className="text-sm text-muted-foreground">
                Your credentials are validated against our secure MongoDB
                database.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Right Side - Login Form */}
        <motion.div
          className="bg-card rounded-2xl p-8 border border-border shadow-xl"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-6"
            disabled={isLoading}
            type="button"
          >
            <ChevronLeft className="w-5 h-5" />
            <span className="text-sm font-semibold">Back</span>
          </button>

          <h2 className="text-2xl font-black text-foreground mb-6">
            Login to Your Account
          </h2>

          {/* Role Selection */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              type="button"
              onClick={() => handleRoleSelect("student")}
              disabled={isLoading}
              className={`p-4 rounded-xl border-2 transition-all ${
                formData.role === "student"
                  ? "bg-primary/10 border-primary"
                  : "bg-muted/50 border-transparent hover:border-primary/30"
              } ${isLoading ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              <GraduationCap
                className={`w-8 h-8 mx-auto mb-2 ${
                  formData.role === "student"
                    ? "text-primary"
                    : "text-muted-foreground"
                }`}
              />
              <p className="font-bold text-sm text-foreground">Student</p>
            </button>

            <button
              type="button"
              onClick={() => handleRoleSelect("faculty")}
              disabled={isLoading}
              className={`p-4 rounded-xl border-2 transition-all ${
                formData.role === "faculty"
                  ? "bg-accent/10 border-accent"
                  : "bg-muted/50 border-transparent hover:border-accent/30"
              } ${isLoading ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              <Shield
                className={`w-8 h-8 mx-auto mb-2 ${
                  formData.role === "faculty"
                    ? "text-accent"
                    : "text-muted-foreground"
                }`}
              />
              <p className="font-bold text-sm text-foreground">Faculty</p>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="your.email@example.com"
                  disabled={isLoading}
                  className="w-full pl-11 pr-4 py-3 bg-muted rounded-xl border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  disabled={isLoading}
                  className="w-full pl-11 pr-11 py-3 bg-muted rounded-xl border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  disabled={isLoading}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground disabled:opacity-50"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={isLoading}
                  className="w-4 h-4 rounded border-border text-primary focus:ring-primary disabled:opacity-50"
                />
                <span className="text-sm text-muted-foreground">
                  Remember me
                </span>
              </label>

              <button
                type="button"
                disabled={isLoading}
                className="text-sm text-primary font-semibold hover:underline disabled:opacity-50"
              >
                Forgot Password?
              </button>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full px-6 py-3 bg-gradient-to-r from-primary to-accent text-white rounded-xl font-bold hover:opacity-90 transition-all shadow-lg flex items-center justify-center gap-2 mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Logging in...
                </>
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  Login as {formData.role === "faculty" ? "Faculty" : "Student"}
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-card text-muted-foreground">or</span>
            </div>
          </div>

          {/* Sign Up Link */}
          <p className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <button
              onClick={onGoToSignUp}
              disabled={isLoading}
              className="text-primary font-bold hover:underline disabled:opacity-50"
              type="button"
            >
              Sign up here
            </button>
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default LoginPage;
