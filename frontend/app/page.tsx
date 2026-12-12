"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  FileText,
  Zap,
  Layers,
  Cpu,
  ShieldCheck,
  Sun,
  Moon,
  CornerDownLeft,
  CheckCircle2,
  Files,
  Plus,
} from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import { getStoredSession, saveGuestSession } from "../lib/auth";

export default function LandingPage() {
  const router = useRouter();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("documind_theme");
    if (savedTheme === "dark") {
      setIsDarkMode(true);
      document.documentElement.classList.add("dark");
    } else {
      setIsDarkMode(false);
      document.documentElement.classList.remove("dark");
    }

    const session = getStoredSession();
    setHasSession(Boolean(session.token || session.isGuest));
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

  const handleTryGuest = () => {
    saveGuestSession();
    router.push("/chat");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] dark:bg-[#101513] text-[#181D1A] dark:text-[#F2EFE9]">
      {/* Sticky Minimal Editorial Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#E6E1D6]/80 dark:border-[#1E2622] bg-[#FBF9F5]/90 dark:bg-[#101513]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandLogo size="sm" />
            <span className="font-editorial text-xl font-semibold tracking-tight text-[#181D1A] dark:text-[#F2EFE9]">
              RAG
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#545952] dark:text-[#A4ACA7]">
            <a href="#features" className="hover:text-[#113C2D] dark:hover:text-white transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#113C2D] dark:hover:text-white transition-colors">
              How it works
            </a>
            <a href="#privacy" className="hover:text-[#113C2D] dark:hover:text-white transition-colors">
              Cloud &amp; Local
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="p-2 rounded-lg text-[#545952] dark:text-[#A4ACA7] hover:bg-[#EFECE3] dark:hover:bg-[#1A231E] transition-colors"
            >
              {isDarkMode ? (
                <Sun className="w-4 h-4 text-[#F6DF6C]" />
              ) : (
                <Moon className="w-4 h-4 text-[#113C2D]" />
              )}
            </button>

            {hasSession ? (
              <Link
                href="/chat"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#113C2D] hover:bg-[#18523E] dark:bg-[#1B5943] dark:hover:bg-[#237054] text-white text-sm font-medium transition-colors shadow-sm"
              >
                <span>Open Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3.5 py-2 rounded-lg text-sm font-medium text-[#2A302C] dark:text-[#E5E2DC] hover:bg-[#EFECE3] dark:hover:bg-[#1A231E] transition-colors"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#113C2D] hover:bg-[#18523E] dark:bg-[#1B5943] dark:hover:bg-[#237054] text-white text-sm font-medium transition-colors shadow-sm"
                >
                  <span>Sign up</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-16 sm:pt-24 pb-14 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F3F0E9] dark:bg-[#18211D] border border-[#E2DDD1] dark:border-[#26342D] text-xs font-medium text-[#454A46] dark:text-[#B9C1BC] mb-6">
            <span className="w-2 h-2 rounded-full bg-[#113C2D] dark:bg-emerald-400" />
            <span>Context-Aware Document Intelligence · OpenAI &amp; Local Ollama</span>
          </div>

          <h1 className="font-editorial text-4xl sm:text-6xl font-medium tracking-tight leading-[1.1] text-[#181D1A] dark:text-[#F2EFE9] max-w-3xl mx-auto">
            Understand any{" "}
            <span className="relative inline-block px-1">
              <span className="relative z-10">document</span>
              <span className="absolute left-0 right-0 bottom-1.5 sm:bottom-2 h-3.5 sm:h-5 bg-[#F6DF6C] dark:bg-[#F6DF6C]/35 -z-0" />
            </span>{" "}
            with verified clarity.
          </h1>

          <p className="mt-6 text-base sm:text-lg text-[#5E635C] dark:text-[#9AA39D] max-w-2xl mx-auto leading-relaxed">
            Upload PDFs, Word contracts, Markdown notes, or CSV datasets. Ask complex questions and watch
            grounded answers stream token-by-token using cloud GPT-4 or private local Ollama models.
          </p>

          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href={hasSession ? "/chat" : "/signup"}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#113C2D] hover:bg-[#18523E] dark:bg-[#1B5943] dark:hover:bg-[#237054] text-white text-sm font-medium shadow-sm transition-all"
            >
              <span>{hasSession ? "Go to Workspace" : "Get started free"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            {!hasSession && (
              <Link
                href="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-[#D7D1C3] dark:border-[#2A3730] bg-white dark:bg-[#161D1A] hover:border-[#113C2D]/50 text-[#181D1A] dark:text-[#F2EFE9] text-sm font-medium transition-colors"
              >
                <span>Sign in to account</span>
              </Link>
            )}
          </div>

          {!hasSession && (
            <div className="mt-4">
              <button
                type="button"
                onClick={handleTryGuest}
                className="text-xs font-medium text-[#5E635C] dark:text-[#969F99] hover:text-[#113C2D] dark:hover:text-[#F6DF6C] underline underline-offset-4 transition-colors"
              >
                Or explore immediately as a Guest →
              </button>
            </div>
          )}

          {/* Editorial Product Mockup Preview */}
          <div className="mt-14 max-w-4xl mx-auto rounded-2xl border border-[#DED8CB] dark:border-[#232F29] bg-[#F3F0E9] dark:bg-[#0D1210] p-2 sm:p-3 shadow-[0_20px_50px_rgba(17,60,45,0.08)]">
            <div className="rounded-xl overflow-hidden border border-[#E4DFD4] dark:border-[#1E2723] bg-[#FBF9F5] dark:bg-[#101513] flex flex-col sm:flex-row min-h-[340px] text-left">
              {/* Mock Sidebar */}
              <div className="hidden sm:flex w-52 bg-[#F3F0E9] dark:bg-[#0B0F0D] border-r border-[#E4DFD4] dark:border-[#1E2622] p-3.5 flex-col justify-between shrink-0">
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <BrandLogo size="sm" />
                    <span className="font-editorial text-base font-semibold">RAG</span>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#113C2D] text-white text-xs font-medium mb-2">
                    <Plus className="w-3.5 h-3.5" />
                    <span>New chat</span>
                  </div>
                  <div className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-[#454A46] dark:text-[#A4ACA7] mb-4">
                    <Files className="w-3.5 h-3.5" />
                    <span>Documents</span>
                    <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-[#E4DFD4] dark:bg-[#1F2A25]">
                      2
                    </span>
                  </div>
                  <div className="text-[10px] font-semibold tracking-wider text-[#7A7D75] uppercase px-1 mb-1.5">
                    Chats
                  </div>
                  <div className="px-2 py-1.5 rounded-md bg-[#E6E1D5] dark:bg-[#19231E] text-xs font-medium truncate">
                    Q4 Vendor Contract Review
                  </div>
                  <div className="px-2 py-1.5 text-xs text-[#6D716A] truncate">
                    Architecture Spec Summary
                  </div>
                </div>
                <div className="pt-2 border-t border-[#E4DFD4] dark:border-[#1E2622] text-[10px] text-[#7A7D75] flex items-center justify-between">
                  <span>Ollama · llama3</span>
                  <span className="w-2 h-2 rounded-full bg-[#113C2D] dark:bg-emerald-400" />
                </div>
              </div>

              {/* Mock Workspace Area */}
              <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 relative">
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md border border-[#DED8CB] dark:border-[#24302A] bg-white dark:bg-[#171E1B] text-[11px] font-medium text-[#454A46] dark:text-[#D5DDD8]">
                  OpenAI / gpt-4o
                </div>

                <BrandLogo size="lg" />
                <h2 className="font-editorial text-2xl sm:text-3xl font-medium mt-4 mb-1.5 text-center">
                  What do you want to{" "}
                  <span className="relative inline-block px-0.5">
                    <span className="relative z-10">know</span>
                    <span className="absolute left-0 right-0 bottom-1 h-2.5 bg-[#F6DF6C] dark:bg-[#F6DF6C]/35 -z-0" />
                  </span>
                  ?
                </h2>
                <p className="text-xs text-[#6B6F68] dark:text-[#9AA39D] mb-5">
                  2 documents loaded in context ·{" "}
                  <span className="underline text-[#181D1A] dark:text-white">Upload another</span>
                </p>

                <div className="w-full max-w-md rounded-xl border border-[#2C5345]/45 bg-white dark:bg-[#171E1B] p-3.5 shadow-sm">
                  <div className="text-xs text-[#7C8078] mb-5">
                    Ask a question about your documents...
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-[#878B83]">
                      Enter to send · Shift + Enter for a new line
                    </span>
                    <span className="w-6 h-6 rounded-md bg-[#113C2D] text-white flex items-center justify-center">
                      <CornerDownLeft className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 border-t border-[#E6E1D6] dark:border-[#1E2622]">
          <div className="max-w-xl mb-10">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#113C2D] dark:text-[#F6DF6C]">
              Built for deep reading
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium mt-2">
              Everything you need to interrogate complex documents.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="p-6 rounded-2xl border border-[#E5E0D4] dark:border-[#222D28] bg-white dark:bg-[#151B18]">
              <div className="w-10 h-10 rounded-xl bg-[#EFF4F0] dark:bg-[#1A2922] flex items-center justify-center mb-4">
                <FileText className="w-5 h-5 text-[#113C2D] dark:text-emerald-400" />
              </div>
              <h3 className="font-semibold text-base mb-2">Any Document Format</h3>
              <p className="text-sm text-[#5E635C] dark:text-[#9AA39D] leading-relaxed">
                Ingest PDFs with page markers, Word (.docx) tables, Markdown, CSV datasets, JSON, and plain text files up to 25MB.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-[#E5E0D4] dark:border-[#222D28] bg-white dark:bg-[#151B18]">
              <div className="w-10 h-10 rounded-xl bg-[#FDF6D7] dark:bg-[#2A2616] flex items-center justify-center mb-4">
                <Zap className="w-5 h-5 text-[#7A620B] dark:text-[#F6DF6C]" />
              </div>
              <h3 className="font-semibold text-base mb-2">Token-by-Token SSE</h3>
              <p className="text-sm text-[#5E635C] dark:text-[#9AA39D] leading-relaxed">
                Watch structured Markdown, comparison tables, and code blocks stream live—with instant Stop Generating control.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-[#E5E0D4] dark:border-[#222D28] bg-white dark:bg-[#151B18]">
              <div className="w-10 h-10 rounded-xl bg-[#EFF4F0] dark:bg-[#1A2922] flex items-center justify-center mb-4">
                <Layers className="w-5 h-5 text-[#113C2D] dark:text-emerald-400" />
              </div>
              <h3 className="font-semibold text-base mb-2">Rolling Memory</h3>
              <p className="text-sm text-[#5E635C] dark:text-[#9AA39D] leading-relaxed">
                Maintains recent turns and automatically summarizes older conversation threads so context is never lost or truncated.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-[#E5E0D4] dark:border-[#222D28] bg-white dark:bg-[#151B18]">
              <div className="w-10 h-10 rounded-xl bg-[#EFF4F0] dark:bg-[#1A2922] flex items-center justify-center mb-4">
                <Cpu className="w-5 h-5 text-[#113C2D] dark:text-emerald-400" />
              </div>
              <h3 className="font-semibold text-base mb-2">Cloud or Local Ollama</h3>
              <p className="text-sm text-[#5E635C] dark:text-[#9AA39D] leading-relaxed">
                Switch seamlessly between OpenAI GPT-4o and private offline models like Llama 3 or Mistral running via Ollama.
              </p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="bg-[#F3F0E9] dark:bg-[#0D1210] border-y border-[#E6E1D6] dark:border-[#1E2622] py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-xl mx-auto mb-12">
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium">
                From raw file to clear answers in three steps
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-[#FBF9F5] dark:bg-[#141A17] p-6 rounded-2xl border border-[#E4DFD4] dark:border-[#222D28]">
                <span className="font-editorial text-2xl font-semibold text-[#113C2D] dark:text-[#F6DF6C]">
                  01
                </span>
                <h3 className="font-semibold text-base mt-3 mb-2">Upload your documents</h3>
                <p className="text-sm text-[#5E635C] dark:text-[#9AA39D]">
                  Drop PDFs, contracts, or research notes right into your session or the Documents hub. Text is extracted cleanly.
                </p>
              </div>

              <div className="bg-[#FBF9F5] dark:bg-[#141A17] p-6 rounded-2xl border border-[#E4DFD4] dark:border-[#222D28]">
                <span className="font-editorial text-2xl font-semibold text-[#113C2D] dark:text-[#F6DF6C]">
                  02
                </span>
                <h3 className="font-semibold text-base mt-3 mb-2">Pick your AI engine</h3>
                <p className="text-sm text-[#5E635C] dark:text-[#9AA39D]">
                  Use OpenAI GPT-4 for frontier reasoning or toggle to local Ollama models when analyzing sensitive documents offline.
                </p>
              </div>

              <div className="bg-[#FBF9F5] dark:bg-[#141A17] p-6 rounded-2xl border border-[#E4DFD4] dark:border-[#222D28]">
                <span className="font-editorial text-2xl font-semibold text-[#113C2D] dark:text-[#F6DF6C]">
                  03
                </span>
                <h3 className="font-semibold text-base mt-3 mb-2">Ask follow-ups effortlessly</h3>
                <p className="text-sm text-[#5E635C] dark:text-[#9AA39D]">
                  Every session saves your full history and condenses long threads automatically so follow-up questions stay sharp.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Cloud & Local Privacy Callout */}
        <section id="privacy" className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
          <div className="rounded-2xl bg-[#113C2D] dark:bg-[#153D2F] text-white p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-white/10 text-xs font-medium text-[#F6DF6C] mb-4">
                <ShieldCheck className="w-4 h-4" />
                <span>Private-by-design architecture</span>
              </div>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium leading-tight">
                Run 100% locally with Ollama, or scale with GPT-4.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-white/80 leading-relaxed">
                Keep proprietary contracts and internal docs on your own machine with SQLite storage and local Ollama inference, without changing a single line of workflow.
              </p>
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/85">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#F6DF6C]" /> Local SQLite persistence
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#F6DF6C]" /> Zero hardcoded keys
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#F6DF6C]" /> Domain-grounded prompts
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-3 w-full md:w-auto shrink-0">
              <Link
                href={hasSession ? "/chat" : "/signup"}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#F6DF6C] hover:bg-[#f2d64b] text-[#113C2D] text-sm font-semibold transition-colors"
              >
                <span>{hasSession ? "Open Workspace" : "Create Free Account"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center px-6 py-3 rounded-xl border border-white/25 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E6E1D6] dark:border-[#1E2622] py-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6D716A] dark:text-[#8E9690]">
          <div className="flex items-center gap-2">
            <BrandLogo size="sm" />
            <span className="font-editorial text-sm font-semibold text-[#181D1A] dark:text-[#F2EFE9]">
              RAG
            </span>
            <span>· Context-Aware Document Intelligence</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-[#113C2D] dark:hover:text-white transition-colors">
              Log in
            </Link>
            <Link href="/signup" className="hover:text-[#113C2D] dark:hover:text-white transition-colors">
              Sign up
            </Link>
            <button
              onClick={handleTryGuest}
              className="hover:text-[#113C2D] dark:hover:text-white transition-colors"
            >
              Guest Workspace
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
