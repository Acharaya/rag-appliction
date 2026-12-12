"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import {
  fetchSessions,
  fetchSessionDetail,
  createSession,
  updateSessionTitle,
  deleteSession,
  fetchModels,
  fetchAllDocuments,
  uploadDocument,
  deleteDocument,
  streamChat,
  fetchCurrentUser,
} from "../../lib/api";
import { getStoredSession, clearAuthSession } from "../../lib/auth";
import { Session, SessionDetail, Message, ModelsResponse, AttachedDocument } from "../../lib/types";
import { Sidebar } from "../../components/Sidebar";
import { ChatWindow } from "../../components/ChatWindow";
import { DocumentsView } from "../../components/DocumentsView";

export default function WorkspaceChatPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [currentSession, setCurrentSession] = useState<SessionDetail | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [allDocuments, setAllDocuments] = useState<AttachedDocument[]>([]);
  const [modelsData, setModelsData] = useState<ModelsResponse | null>(null);

  // Navigation view: Chat vs Documents Library
  const [activeView, setActiveView] = useState<"chat" | "documents">("chat");

  // Model & Provider Selection
  const [selectedProvider, setSelectedProvider] = useState<"openai" | "ollama">("openai");
  const [selectedModel, setSelectedModel] = useState<string>("gpt-4o");

  // Streaming & Uploading states
  const [isStreaming, setIsStreaming] = useState(false);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const savedTheme = localStorage.getItem("documind_theme");
    if (savedTheme === "dark") {
      setIsDarkMode(true);
      document.documentElement.classList.add("dark");
    } else {
      setIsDarkMode(false);
      document.documentElement.classList.remove("dark");
    }

    verifyAuthAndLoad();
  }, []);

  const verifyAuthAndLoad = async () => {
    const session = getStoredSession();
    if (!session.token && !session.isGuest) {
      router.replace("/login");
      return;
    }

    if (session.token) {
      try {
        const user = await fetchCurrentUser(session.token);
        setUserEmail(user.email);
      } catch {
        // Token expired or invalid
        clearAuthSession();
        router.replace("/login");
        return;
      }
    } else if (session.isGuest) {
      setUserEmail(session.user?.email || "guest@rag.local");
    }

    setAuthChecked(true);
    await loadInitialData();
  };

  const loadInitialData = async () => {
    try {
      const [models, sessionsList, docsList] = await Promise.all([
        fetchModels().catch(() => null),
        fetchSessions().catch(() => []),
        fetchAllDocuments().catch(() => []),
      ]);

      if (models) {
        setModelsData(models);
        if (!models.openai_configured && models.ollama_online) {
          const firstOllama = models.models.find((m) => m.provider === "ollama");
          if (firstOllama) {
            setSelectedProvider("ollama");
            setSelectedModel(firstOllama.id);
          }
        }
      }

      setAllDocuments(docsList);
      setSessions(sessionsList);

      if (sessionsList.length > 0) {
        await handleSelectSession(sessionsList[0].id);
      } else {
        setActiveSessionId(null);
        setCurrentSession(null);
        setMessages([]);
      }
    } catch (e: any) {
      console.error("Initialization error:", e);
      setErrorMessage(e.message || "Failed to connect to backend server");
    }
  };

  const handleSignOut = () => {
    clearAuthSession();
    router.push("/");
  };

  const handleToggleTheme = () => {
    const nextDark = !isDarkMode;
    setIsDarkMode(nextDark);
    if (nextDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("documind_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("documind_theme", "light");
    }
  };

  const handleSelectSession = async (sessionId: string) => {
    setActiveView("chat");
    setActiveSessionId(sessionId);
    setErrorMessage(null);
    try {
      const detail = await fetchSessionDetail(sessionId);
      setCurrentSession(detail);
      setMessages(detail.messages || []);
    } catch (e: any) {
      console.error("Failed to load session detail:", e);
      setErrorMessage(`Failed to load chat history: ${e.message}`);
    }
  };

  const handleNewChat = () => {
    if (isStreaming) {
      handleStopStreaming();
    }
    setActiveView("chat");
    setActiveSessionId(null);
    setCurrentSession(null);
    setMessages([]);
    setErrorMessage(null);
  };

  const handleDeleteSession = async (sessionId: string) => {
    try {
      await deleteSession(sessionId);
      const remaining = sessions.filter((s) => s.id !== sessionId);
      setSessions(remaining);
      fetchAllDocuments().then(setAllDocuments).catch(() => {});

      if (activeSessionId === sessionId) {
        if (remaining.length > 0) {
          await handleSelectSession(remaining[0].id);
        } else {
          setActiveSessionId(null);
          setCurrentSession(null);
          setMessages([]);
        }
      }
    } catch (e: any) {
      setErrorMessage(`Failed to delete chat: ${e.message}`);
    }
  };

  const handleRenameSession = async (sessionId: string, newTitle: string) => {
    try {
      const updated = await updateSessionTitle(sessionId, newTitle);
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, title: updated.title } : s))
      );
      if (currentSession?.id === sessionId) {
        setCurrentSession((prev) => (prev ? { ...prev, title: updated.title } : null));
      }
    } catch (e: any) {
      setErrorMessage(`Failed to rename chat: ${e.message}`);
    }
  };

  const ensureActiveSession = async (initialTitle = "New Chat"): Promise<string> => {
    if (activeSessionId) return activeSessionId;
    const newSession = await createSession(initialTitle);
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    setCurrentSession({
      ...newSession,
      messages: [],
      documents: [],
    });
    return newSession.id;
  };

  const handleSendMessage = async (text: string, retryFailedMsgId?: string) => {
    if (!text.trim() || isStreaming) return;

    setErrorMessage(null);
    let targetSessionId: string;

    try {
      targetSessionId = await ensureActiveSession();
    } catch (e: any) {
      setErrorMessage(`Failed to start chat session: ${e.message}`);
      return;
    }

    const assistantMessageId = `assistant-${Date.now()}`;
    const initialAssistantMessage: Message = {
      id: assistantMessageId,
      role: "assistant",
      content: "",
      timestamp: new Date().toISOString(),
      provider: selectedProvider,
      model: selectedModel,
      isStreaming: true,
    };

    if (retryFailedMsgId) {
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== retryFailedMsgId),
        initialAssistantMessage,
      ]);
    } else {
      const userMessage: Message = {
        id: `user-${Date.now()}`,
        role: "user",
        content: text,
        timestamp: new Date().toISOString(),
        provider: selectedProvider,
        model: selectedModel,
      };
      setMessages((prev) => [...prev, userMessage, initialAssistantMessage]);
    }

    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    await streamChat(
      {
        session_id: targetSessionId,
        message: text,
        provider: selectedProvider,
        model: selectedModel,
      },
      {
        onToken: (token: string) => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMessageId
                ? { ...msg, content: msg.content + token }
                : msg
            )
          );
        },
        onDone: () => {
          setIsStreaming(false);
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMessageId ? { ...msg, isStreaming: false } : msg
            )
          );
          fetchSessions().then(setSessions).catch(() => {});
          fetchSessionDetail(targetSessionId)
            .then((detail) => setCurrentSession(detail))
            .catch(() => {});
        },
        onError: (err: string) => {
          setIsStreaming(false);
          setMessages((prev) =>
            prev.map((msg) => {
              if (msg.id !== assistantMessageId) return msg;
              if (msg.content) {
                setErrorMessage(err);
                return { ...msg, isStreaming: false };
              }
              return {
                ...msg,
                isStreaming: false,
                isError: true,
                retryPrompt: text,
                content: err,
              };
            })
          );
        },
      },
      controller.signal
    );
  };

  const handleStopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setMessages((prev) =>
      prev.map((msg) => (msg.isStreaming ? { ...msg, isStreaming: false } : msg))
    );
  };

  const handleFileUpload = async (file: File) => {
    setIsUploadingDoc(true);
    setErrorMessage(null);
    try {
      const targetSessionId = await ensureActiveSession(`Doc: ${file.name.slice(0, 30)}`);
      const doc = await uploadDocument(targetSessionId, file);

      setCurrentSession((prev) =>
        prev
          ? { ...prev, documents: [...prev.documents, doc] }
          : {
              id: targetSessionId,
              title: `Doc: ${file.name.slice(0, 30)}`,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              message_count: 0,
              document_count: 1,
              messages: [],
              documents: [doc],
            }
      );

      fetchSessions().then(setSessions).catch(() => {});
      fetchAllDocuments().then(setAllDocuments).catch(() => {});
    } catch (e: any) {
      setErrorMessage(e.message || "Failed to upload document");
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const handleRemoveDoc = async (docId: string) => {
    try {
      await deleteDocument(docId);
      setCurrentSession((prev) =>
        prev
          ? {
              ...prev,
              documents: prev.documents.filter((d) => d.id !== docId),
            }
          : null
      );
      setAllDocuments((prev) => prev.filter((d) => d.id !== docId));
      fetchSessions().then(setSessions).catch(() => {});
    } catch (e: any) {
      setErrorMessage(`Failed to remove document: ${e.message}`);
    }
  };

  const handleRefreshModels = async () => {
    try {
      const models = await fetchModels();
      setModelsData(models);
    } catch (e: any) {
      setErrorMessage(`Failed to query models: ${e.message}`);
    }
  };

  if (!authChecked) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#FBF9F5] dark:bg-[#101513] text-[#113C2D] dark:text-[#F6DF6C]">
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading workspace...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#FBF9F5] dark:bg-[#101513]">
      <Sidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        activeView={activeView}
        onSelectSession={handleSelectSession}
        onNewChat={handleNewChat}
        onOpenDocuments={() => {
          setActiveView("documents");
          fetchAllDocuments().then(setAllDocuments).catch(() => {});
        }}
        onDeleteSession={handleDeleteSession}
        onRenameSession={handleRenameSession}
        isDarkMode={isDarkMode}
        onToggleTheme={handleToggleTheme}
        isOpen={isSidebarOpen}
        onCloseMobile={() => setIsSidebarOpen(false)}
        modelsData={modelsData}
        totalDocCount={allDocuments.length}
        userEmail={userEmail}
        onSignOut={handleSignOut}
      />

      {activeView === "documents" ? (
        <DocumentsView
          documents={allDocuments}
          isUploadingDoc={isUploadingDoc}
          onUploadDocument={handleFileUpload}
          onDeleteDocument={handleRemoveDoc}
          onOpenChatForSession={handleSelectSession}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          modelsData={modelsData}
          selectedProvider={selectedProvider}
          selectedModel={selectedModel}
          onSelectModel={(provider, model) => {
            setSelectedProvider(provider);
            setSelectedModel(model);
          }}
          onRefreshModels={handleRefreshModels}
        />
      ) : (
        <ChatWindow
          currentSession={currentSession}
          messages={messages}
          isStreaming={isStreaming}
          onSendMessage={(text) => handleSendMessage(text)}
          onRetryMessage={(prompt, failedMsgId) => handleSendMessage(prompt, failedMsgId)}
          onStopStreaming={handleStopStreaming}
          onFileUpload={handleFileUpload}
          isUploadingDoc={isUploadingDoc}
          onRemoveDoc={handleRemoveDoc}
          modelsData={modelsData}
          selectedProvider={selectedProvider}
          selectedModel={selectedModel}
          onSelectModel={(provider, model) => {
            setSelectedProvider(provider);
            setSelectedModel(model);
          }}
          onRefreshModels={handleRefreshModels}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          errorMessage={errorMessage}
          onClearError={() => setErrorMessage(null)}
        />
      )}
    </div>
  );
}
