"use client";

import React, { useState } from "react";
import {
  Plus,
  MessageSquare,
  Search,
  Trash2,
  Edit2,
  Check,
  X,
  Files,
  Sun,
  Moon,
  PanelLeftClose,
  LogOut,
} from "lucide-react";
import { Session, ModelsResponse } from "../lib/types";
import { BrandLogo } from "./BrandLogo";

interface SidebarProps {
  sessions: Session[];
  activeSessionId: string | null;
  activeView: "chat" | "documents";
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onOpenDocuments: () => void;
  onDeleteSession: (id: string) => void;
  onRenameSession: (id: string, newTitle: string) => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  isOpen: boolean;
  onCloseMobile: () => void;
  modelsData: ModelsResponse | null;
  totalDocCount: number;
  userEmail?: string | null;
  onSignOut?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  sessions,
  activeSessionId,
  activeView,
  onSelectSession,
  onNewChat,
  onOpenDocuments,
  onDeleteSession,
  onRenameSession,
  isDarkMode,
  onToggleTheme,
  isOpen,
  onCloseMobile,
  modelsData,
  totalDocCount,
  userEmail,
  onSignOut,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const filteredSessions = sessions.filter((s) =>
    s.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const startEditing = (s: Session, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSessionId(s.id);
    setEditTitle(s.title);
  };

  const saveEditing = (s: Session, e: React.MouseEvent) => {
    e.stopPropagation();
    if (editTitle.trim()) {
      onRenameSession(s.id, editTitle.trim());
    }
    setEditingSessionId(null);
  };

  const cancelEditing = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSessionId(null);
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-40 md:hidden"
        />
      )}

      {/* Warm Stone Editorial Sidebar */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 flex flex-col w-64 h-full bg-[#F3F0E9] dark:bg-[#0B0F0D] text-[#181D1A] dark:text-[#F2EFE9] border-r border-[#E4DFD4] dark:border-[#1E2622] transition-transform duration-300 ease-in-out shrink-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Top Brand Row */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3">
          <button
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
            className="flex items-center gap-2.5 text-left group focus:outline-none"
          >
            <BrandLogo size="sm" />
            <span className="font-editorial text-[19px] font-semibold tracking-tight text-[#181D1A] dark:text-[#F2EFE9]">
              RAG
            </span>
          </button>

          <button
            onClick={onCloseMobile}
            className="md:hidden p-1.5 rounded-lg text-[#6D716A] hover:text-[#181D1A] dark:text-[#9AA39D] dark:hover:text-white hover:bg-[#E7E2D6] dark:hover:bg-[#19221E]"
            title="Close sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        {/* + New chat CTA & Documents link */}
        <div className="px-3 space-y-1.5">
          <button
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-start gap-2.5 px-3.5 py-2.5 rounded-lg bg-[#113C2D] hover:bg-[#18523E] dark:bg-[#1A5641] dark:hover:bg-[#216950] text-white font-medium text-[13px] shadow-sm transition-colors active:scale-[0.99]"
          >
            <Plus className="w-4 h-4 stroke-[2.2]" />
            <span>New chat</span>
          </button>

          <button
            onClick={() => {
              onOpenDocuments();
              onCloseMobile();
            }}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
              activeView === "documents"
                ? "bg-[#E7E2D6] dark:bg-[#18221D] text-[#113C2D] dark:text-[#F2EFE9]"
                : "text-[#424743] dark:text-[#B9C1BC] hover:bg-[#E9E4DA] dark:hover:bg-[#151D19]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Files className="w-4 h-4 text-[#5A5F59] dark:text-[#8E9690]" />
              <span>Documents</span>
            </span>
            {totalDocCount > 0 && (
              <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-md bg-[#E2DDD1] dark:bg-[#222D28] text-[#454A46] dark:text-[#B9C1BC]">
                {totalDocCount}
              </span>
            )}
          </button>
        </div>

        {/* CHATS Section */}
        <div className="px-4 pt-5 pb-1.5 flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-[#7A7D75] dark:text-[#7D857F] uppercase">
            Chats
          </span>
        </div>

        {/* Search input appears automatically when history grows */}
        {sessions.length > 4 && (
          <div className="px-3 pb-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#878B83] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter chats..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#EAE6DC] dark:bg-[#141B18] border border-transparent focus:border-[#113C2D]/40 dark:focus:border-[#2A6E56] text-xs text-[#181D1A] dark:text-[#F2EFE9] placeholder-[#878B83] focus:outline-none transition-colors"
              />
            </div>
          </div>
        )}

        {/* Chat History List */}
        <div className="flex-1 overflow-y-auto px-3 space-y-0.5 py-1">
          {filteredSessions.length === 0 ? (
            <div className="px-1 py-1 text-xs text-[#7D8078] dark:text-[#7A827C]">
              {searchQuery ? "No matching chats." : "No chats yet."}
            </div>
          ) : (
            filteredSessions.map((session) => {
              const isActive = activeView === "chat" && session.id === activeSessionId;
              const isEditing = editingSessionId === session.id;

              return (
                <div
                  key={session.id}
                  onClick={() => {
                    onSelectSession(session.id);
                    onCloseMobile();
                  }}
                  className={`group relative flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] cursor-pointer transition-colors ${
                    isActive
                      ? "bg-[#E6E1D5] dark:bg-[#19231E] text-[#181D1A] dark:text-[#F2EFE9] font-medium"
                      : "text-[#4C514C] dark:text-[#A4ACA7] hover:bg-[#EAE5DA] dark:hover:bg-[#141C18] hover:text-[#181D1A] dark:hover:text-[#F2EFE9]"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1 pr-1">
                    <MessageSquare
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? "text-[#113C2D] dark:text-[#6EE7B7]" : "text-[#82867F]"
                      }`}
                    />

                    {isEditing ? (
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && editTitle.trim()) {
                            onRenameSession(session.id, editTitle.trim());
                            setEditingSessionId(null);
                          } else if (e.key === "Escape") {
                            setEditingSessionId(null);
                          }
                        }}
                        autoFocus
                        className="w-full bg-white dark:bg-[#101513] border border-[#113C2D] px-1.5 py-0.5 rounded text-xs text-[#181D1A] dark:text-[#F2EFE9] focus:outline-none"
                      />
                    ) : (
                      <span className="truncate">{session.title}</span>
                    )}
                  </div>

                  {/* Actions (Rename / Delete) */}
                  <div className="flex items-center gap-0.5 shrink-0">
                    {isEditing ? (
                      <>
                        <button
                          onClick={(e) => saveEditing(session, e)}
                          title="Save title"
                          className="p-1 text-[#113C2D] dark:text-emerald-400"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={cancelEditing}
                          title="Cancel"
                          className="p-1 text-rose-600 dark:text-rose-400"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 transition-opacity">
                        <button
                          onClick={(e) => startEditing(session, e)}
                          title="Rename chat"
                          className="p-1 rounded hover:bg-[#DBD5C7] dark:hover:bg-[#222D28] text-[#6E726B] hover:text-[#181D1A] dark:hover:text-white transition-colors"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm(`Delete "${session.title}"?`)) {
                              onDeleteSession(session.id);
                            }
                          }}
                          title="Delete chat"
                          className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950/60 text-[#6E726B] hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Editorial Footer (User Email + Sign Out + Theme Toggle) */}
        <div className="px-3.5 py-3 border-t border-[#E4DFD4] dark:border-[#1E2622] space-y-2.5 text-xs text-[#5E635C] dark:text-[#969F99]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  modelsData?.ollama_online || modelsData?.openai_configured
                    ? "bg-[#113C2D] dark:bg-emerald-400"
                    : "bg-amber-500"
                }`}
                title={
                  modelsData?.ollama_online
                    ? "Local Ollama Online"
                    : modelsData?.openai_configured
                    ? "OpenAI Configured"
                    : "No LLM Provider Configured"
                }
              />
              <span className="truncate text-[11px] font-medium">
                {modelsData?.ollama_online
                  ? "Ollama Ready"
                  : modelsData?.openai_configured
                  ? "OpenAI Ready"
                  : "Configure LLM"}
              </span>
            </div>

            <button
              onClick={onToggleTheme}
              title={isDarkMode ? "Switch to light paper theme" : "Switch to dark theme"}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-[#E7E2D6] dark:hover:bg-[#19231E] text-[#454A46] dark:text-[#B9C1BC] transition-colors text-[11px] font-medium"
            >
              {isDarkMode ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#F6DF6C]" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#113C2D]" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>

          {userEmail && onSignOut && (
            <div className="pt-2 border-t border-[#E4DFD4]/80 dark:border-[#1E2622] flex items-center justify-between gap-2">
              <span
                className="truncate text-[11px] text-[#545952] dark:text-[#A4ACA7] max-w-[130px]"
                title={userEmail}
              >
                {userEmail}
              </span>
              <button
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#2A302C] dark:text-[#D5DDD8] hover:text-[#113C2D] dark:hover:text-[#F6DF6C] transition-colors shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
