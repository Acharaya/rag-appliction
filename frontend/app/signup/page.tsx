"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  Loader2,
  AlertTriangle,
  Sun,
  Moon,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { BrandLogo } from "../../components/BrandLogo";
import { signupUser } from "../../lib/api";
import { saveAuthSession, saveGuestSession } from "../../lib/auth";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("documind_theme");
    if (savedTheme === "dark") {
      setIsDarkMode(true);
      document.documentElement.classList.add("dark");
    } else {
      setIsDarkMode(false);
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const toggleTheme = () => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("documind_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("documind_theme", "light");
    }
  };

  const getPasswordStrength = (pwd: string): { label: string; level: number } => {
    if (!pwd) return { label: "", level: 0 };
    let score = 0;
    if (pwd.length >= 6) score++;
    if (pwd.length >= 10) score++;
    if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    if (score <= 1) return { label: "Weak", level: 1 };
    if (score === 2) return { label: "Fair", level: 2 };
    if (score === 3) return { label: "Good", level: 3 };
    return { label: "Strong", level: 4 };
  };

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter them.");
      return;
    }

    setIsLoading(true);
    try {
      const auth = await signupUser(fullName.trim(), email.trim(), password);
      saveAuthSession(auth.access_token, auth.user);
      router.push("/chat");
    } catch (err: any) {
      setError(err.message || "Unable to create account. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestContinue = () => {
    saveGuestSession();
    router.push("/chat");
  };

  return (
    <div className="min-h-screen flex bg-[#FBF9F5] dark:bg-[#101513] text-[#181D1A] dark:text-[#F2EFE9]">
      {/* Left Editorial Brand Panel (Desktop) */}
      <div className="hidden lg:flex lg:w-[44%] flex-col justify-between bg-[#F3F0E9] dark:bg-[#0B0F0D] border-r border-[#E4DFD4] dark:border-[#1E2622] p-10">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5">
            <BrandLogo size="sm" />
            <span className="font-editorial text-xl font-semibold tracking-tight">RAG</span>
          </Link>
        </div>

        <div className="max-w-md space-y-6">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/80 dark:bg-[#171E1B] border border-[#E2DDD1] dark:border-[#24302A] text-xs font-medium text-[#113C2D] dark:text-[#F6DF6C]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Free Document Workspace</span>
          </div>

          <h2 className="font-editorial text-4xl font-medium leading-tight">
            Start reading{" "}
            <span className="relative inline-block px-0.5">
              <span className="relative z-10">smarter</span>
              <span className="absolute left-0 right-0 bottom-1 h-3 bg-[#F6DF6C] dark:bg-[#F6DF6C]/35 -z-0" />
            </span>{" "}
            in under a minute.
          </h2>

          <p className="text-sm text-[#5E635C] dark:text-[#9AA39D] leading-relaxed">
            Create your workspace to upload PDFs, Word contracts, spreadsheets, and notes—with instant citations and persistent memory.
          </p>

          <div className="rounded-xl border border-[#E2DDD1] dark:border-[#222D28] bg-white/75 dark:bg-[#141A17] p-4 space-y-2.5 text-xs text-[#454A46] dark:text-[#B9C1BC]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#113C2D] dark:text-emerald-400 shrink-0" />
              <span>Upload PDF, DOCX, TXT, MD, CSV, and JSON</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#113C2D] dark:text-emerald-400 shrink-0" />
              <span>Cloud GPT-4o &amp; private offline Ollama support</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#113C2D] dark:text-emerald-400 shrink-0" />
              <span>Automatic history search and summarization</span>
            </div>
          </div>
        </div>

        <div className="text-xs text-[#7A7E77] dark:text-[#7A827C]">
          © {new Date().getFullYear()} RAG · Context-Aware Document Intelligence
        </div>
      </div>

      {/* Right Signup Card Column */}
      <div className="flex-1 flex flex-col justify-between p-4 sm:p-8">
        <div className="flex items-center justify-between max-w-md w-full mx-auto lg:max-w-none">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E635C] dark:text-[#9AA39D] hover:text-[#113C2D] dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to home</span>
          </Link>

          <button
            onClick={toggleTheme}
            title="Toggle theme"
            className="p-2 rounded-lg text-[#545952] dark:text-[#A4ACA7] hover:bg-[#EFECE3] dark:hover:bg-[#1A231E] transition-colors"
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-[#F6DF6C]" />
            ) : (
              <Moon className="w-4 h-4 text-[#113C2D]" />
            )}
          </button>
        </div>

        <div className="w-full max-w-md mx-auto my-6">
          <div className="lg:hidden flex items-center gap-2.5 mb-5">
            <BrandLogo size="sm" />
            <span className="font-editorial text-xl font-semibold">RAG</span>
          </div>

          <div className="rounded-2xl border border-[#E4DFD4] dark:border-[#24302A] bg-white dark:bg-[#171E1B] p-6 sm:p-8 shadow-[0_6px_30px_rgba(17,60,45,0.05)]">
            <h1 className="font-editorial text-3xl font-medium text-[#181D1A] dark:text-[#F2EFE9]">
              Create your{" "}
              <span className="relative inline-block px-0.5">
                <span className="relative z-10">account</span>
                <span className="absolute left-0 right-0 bottom-1 h-2.5 bg-[#F6DF6C] dark:bg-[#F6DF6C]/35 -z-0" />
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-[#6B6F68] dark:text-[#9AA39D] mt-1.5 mb-6">
              Set up your workspace in seconds.
            </p>

            {error && (
              <div className="mb-5 px-3.5 py-2.5 rounded-xl bg-[#FDF2F2] dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-start gap-2 text-xs text-rose-800 dark:text-rose-200">
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="full_name"
                  className="block text-xs font-medium text-[#3F4440] dark:text-[#D5DDD8] mb-1.5"
                >
                  Full name
                </label>
                <input
                  id="full_name"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aryan Tiwary"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D7D1C3] dark:border-[#2B3831] bg-[#FBF9F5] dark:bg-[#111714] text-sm text-[#181D1A] dark:text-[#F2EFE9] placeholder-[#94988F] focus:outline-none focus:border-[#113C2D] dark:focus:border-[#3A7D65] focus:ring-2 focus:ring-[#113C2D]/10 transition-all"
                />
              </div>

              <div>
                <label
                  htmlFor="signup_email"
                  className="block text-xs font-medium text-[#3F4440] dark:text-[#D5DDD8] mb-1.5"
                >
                  Email address
                </label>
                <input
                  id="signup_email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D7D1C3] dark:border-[#2B3831] bg-[#FBF9F5] dark:bg-[#111714] text-sm text-[#181D1A] dark:text-[#F2EFE9] placeholder-[#94988F] focus:outline-none focus:border-[#113C2D] dark:focus:border-[#3A7D65] focus:ring-2 focus:ring-[#113C2D]/10 transition-all"
                />
              </div>

              <div>
                <label
                  htmlFor="signup_password"
                  className="block text-xs font-medium text-[#3F4440] dark:text-[#D5DDD8] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="signup_password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#D7D1C3] dark:border-[#2B3831] bg-[#FBF9F5] dark:bg-[#111714] text-sm text-[#181D1A] dark:text-[#F2EFE9] placeholder-[#94988F] focus:outline-none focus:border-[#113C2D] dark:focus:border-[#3A7D65] focus:ring-2 focus:ring-[#113C2D]/10 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A7E77] hover:text-[#181D1A] dark:hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Password strength bar */}
                {password.length > 0 && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 flex gap-1">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={`h-1 flex-1 rounded-full transition-colors ${
                            strength.level >= step
                              ? strength.level === 1
                                ? "bg-rose-500"
                                : strength.level === 2
                                ? "bg-amber-500"
                                : "bg-[#113C2D] dark:bg-emerald-400"
                              : "bg-[#EAE6DC] dark:bg-[#232D28]"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-medium text-[#6B6F68] dark:text-[#9AA39D]">
                      {strength.label}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="confirm_password"
                  className="block text-xs font-medium text-[#3F4440] dark:text-[#D5DDD8] mb-1.5"
                >
                  Confirm password
                </label>
                <input
                  id="confirm_password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D7D1C3] dark:border-[#2B3831] bg-[#FBF9F5] dark:bg-[#111714] text-sm text-[#181D1A] dark:text-[#F2EFE9] placeholder-[#94988F] focus:outline-none focus:border-[#113C2D] dark:focus:border-[#3A7D65] focus:ring-2 focus:ring-[#113C2D]/10 transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#113C2D] hover:bg-[#18523E] dark:bg-[#1B5943] dark:hover:bg-[#237054] text-white text-sm font-medium shadow-sm transition-all disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating account...</span>
                  </>
                ) : (
                  <>
                    <span>Create account</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#EAE6DC] dark:border-[#24302A]" />
              </div>
              <div className="relative flex justify-center text-[11px]">
                <span className="px-2.5 bg-white dark:bg-[#171E1B] text-[#878B83]">or</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGuestContinue}
              className="w-full py-2.5 px-4 rounded-xl border border-[#D7D1C3] dark:border-[#2A3730] bg-[#FAF8F4] dark:bg-[#131916] hover:bg-[#F3F0E9] dark:hover:bg-[#1B2420] text-xs font-medium text-[#2A302C] dark:text-[#D5DDD8] transition-colors"
            >
              Continue as Guest without an account
            </button>

            <p className="mt-6 text-center text-xs text-[#6B6F68] dark:text-[#9AA39D]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#113C2D] dark:text-[#F6DF6C] hover:underline underline-offset-4"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>

        <div className="h-4" />
      </div>
    </div>
  );
}
