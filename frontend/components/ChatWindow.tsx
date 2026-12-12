"use client";

import React, { useRef, useEffect } from "react";
import { PanelLeft, FileText, AlertTriangle, Layers, Loader2 } from "lucide-react";
import { Message, SessionDetail, ModelsResponse } from "../lib/types";
import { MessageBubble } from "./MessageBubble";
import { ChatInput } from "./ChatInput";
import { ModelSelector } from "./ModelSelector";
import { BrandLogo } from "./BrandLogo";

interface ChatWindowProps {
  currentSession: SessionDetail | null;
  messages: Message[];
  isStreaming: boolean;
  onSendMessage: (text: string) => void;
  onRetryMessage?: (prompt: string, failedMsgId: string) => void;
  onStopStreaming: () => void;
  onFileUpload: (file: File) => Promise<void>;
  isUploadingDoc: boolean;
  onRemoveDoc: (docId: string) => Promise<void>;
  modelsData: ModelsResponse | null;
  selectedProvider: "openai" | "ollama";
  selectedModel: string;
  onSelectModel: (provider: "openai" | "ollama", model: string) => void;
  onRefreshModels: () => void;
  onToggleSidebar: () => void;
  errorMessage: string | null;
  onClearError: () => void;
}

const EXAMPLE_QUESTIONS = [
  "Summarize the key findings and takeaways",
  "Extract all dates, deadlines, and key metrics",
  "Identify potential risks or obligations",
  "Explain the main concepts in plain language",
];

export const ChatWindow: React.FC<ChatWindowProps> = ({
  currentSession,
  messages,
  isStreaming,
  onSendMessage,
  onRetryMessage,
  onStopStreaming,
  onFileUpload,
  isUploadingDoc,
  onRemoveDoc,
  modelsData,
  selectedProvider,
  selectedModel,
  onSelectModel,
  onRefreshModels,
  onToggleSidebar,
  errorMessage,
  onClearError,
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const emptyFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  const attachedDocs = currentSession?.documents || [];
  const isEmptyState = messages.length === 0;

  return (
    <div className="flex-1 flex flex-col h-full bg-[#FBF9F5] dark:bg-[#101513] overflow-hidden relative">
      {/* Minimal Top Bar */}
      <header
        className={`flex items-center justify-between px-4 sm:px-6 py-3 shrink-0 z-10 ${
          isEmptyState
            ? "bg-transparent"
            : "border-b border-[#E7E2D7] dark:border-[#1E2622] bg-[#FBF9F5]/90 dark:bg-[#101513]/90 backdrop-blur-sm"
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-1.5 rounded-lg border border-[#E0DBD0] dark:border-[#24302A] text-[#454A46] dark:text-[#B9C1BC] hover:bg-[#F3F0E9] dark:hover:bg-[#19231E]"
            title="Toggle sidebar"
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          {!isEmptyState && (
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#181D1A] dark:text-[#F2EFE9] truncate">
                {currentSession?.title || "New chat"}
              </h2>
              <div className="flex items-center gap-2 text-[11px] text-[#6D716A] dark:text-[#8E9690]">
                {currentSession?.summary ? (
                  <span
                    className="flex items-center gap-1 text-[#113C2D] dark:text-emerald-400"
                    title="Rolling conversation summary active"
                  >
                    <Layers className="w-3 h-3" />
                    <span>Memory Summarized</span>
                  </span>
                ) : (
                  <span>Context Retained</span>
                )}
                {attachedDocs.length > 0 && (
                  <>
                    <span>·</span>
                    <span className="flex items-center gap-1 text-[#113C2D] dark:text-emerald-400">
                      <FileText className="w-3 h-3" />
                      <span>
                        {attachedDocs.length} Document{attachedDocs.length > 1 ? "s" : ""}
                      </span>
                    </span>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right-aligned Model Selector */}
        <div className="flex items-center gap-2 shrink-0">
          <ModelSelector
            modelsData={modelsData}
            selectedProvider={selectedProvider}
            selectedModel={selectedModel}
            onSelect={onSelectModel}
            onRefresh={onRefreshModels}
          />
        </div>
      </header>

      {/* Friendly Error Alert Banner */}
      {errorMessage && (
        <div className="mx-auto max-w-2xl w-[calc(100%-2rem)] mt-1 mb-2 px-4 py-2.5 rounded-xl bg-[#FDF2F2] dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-center justify-between text-xs text-rose-800 dark:text-rose-200 shadow-sm shrink-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={onClearError}
            className="text-rose-500 hover:text-rose-800 dark:hover:text-white font-bold ml-3"
          >
            ✕
          </button>
        </div>
      )}

      {isEmptyState ? (
        /* Centered Editorial Hero Empty State matching Reference Design */
        <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pb-12 overflow-y-auto">
          <div className="w-full max-w-[640px] flex flex-col items-center text-center">
            <BrandLogo size="lg" />

            <h1 className="font-editorial text-[32px] sm:text-[42px] leading-tight font-medium text-[#181D1A] dark:text-[#F2EFE9] tracking-tight mt-5 mb-2">
              What do you want to{" "}
              <span className="relative inline-block px-0.5">
                <span className="relative z-10">know</span>
                <span className="absolute left-0 right-0 bottom-1.5 h-3.5 bg-[#F6DF6C] dark:bg-[#F6DF6C]/35 -z-0" />
              </span>
              ?
            </h1>

            {/* Hidden File Input for Inline "Upload one to begin" Link */}
            <input
              type="file"
              ref={emptyFileInputRef}
              onChange={async (e) => {
                if (e.target.files && e.target.files[0]) {
                  await onFileUpload(e.target.files[0]);
                  e.target.value = "";
                }
              }}
              accept=".pdf,.docx,.txt,.md,.markdown,.csv,.json"
              className="hidden"
            />

            <p className="text-sm text-[#6B6F68] dark:text-[#9AA39D] mb-7 flex items-center justify-center gap-1.5 flex-wrap">
              {isUploadingDoc ? (
                <span className="inline-flex items-center gap-1.5 text-[#113C2D] dark:text-emerald-400 font-medium">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Parsing and indexing your document...
                </span>
              ) : attachedDocs.length === 0 ? (
                <>
                  <span>You have no documents yet.</span>
                  <button
                    type="button"
                    onClick={() => emptyFileInputRef.current?.click()}
                    className="underline underline-offset-4 decoration-[#181D1A]/70 dark:decoration-[#F2EFE9]/70 text-[#181D1A] dark:text-[#F2EFE9] hover:text-[#113C2D] dark:hover:text-[#F6DF6C] font-medium transition-colors"
                  >
                    Upload one to begin
                  </button>
                </>
              ) : (
                <>
                  <span>
                    {attachedDocs.length} document{attachedDocs.length > 1 ? "s" : ""} loaded in context.
                  </span>
                  <button
                    type="button"
                    onClick={() => emptyFileInputRef.current?.click()}
                    className="underline underline-offset-4 decoration-[#181D1A]/70 dark:decoration-[#F2EFE9]/70 text-[#181D1A] dark:text-[#F2EFE9] hover:text-[#113C2D] dark:hover:text-[#F6DF6C] font-medium transition-colors"
                  >
                    Upload another
                  </button>
                </>
              )}
            </p>

            {/* Centered Input Box */}
            <div className="w-full text-left">
              <ChatInput
                onSendMessage={onSendMessage}
                onStopStreaming={onStopStreaming}
                isStreaming={isStreaming}
                onFileUpload={onFileUpload}
                isUploadingDoc={isUploadingDoc}
                attachedDocs={attachedDocs}
                onRemoveDoc={onRemoveDoc}
                centered={true}
              />
            </div>

            {/* Subtle Clickable Example Questions */}
            <div className="w-full mt-5 flex flex-wrap items-center justify-center gap-2">
              {EXAMPLE_QUESTIONS.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSendMessage(q)}
                  className="px-3 py-1.5 rounded-full border border-[#E4DFD4] dark:border-[#24302A] bg-white/60 dark:bg-[#161D1A]/80 hover:bg-white dark:hover:bg-[#1C2621] hover:border-[#113C2D]/40 dark:hover:border-[#3A7D65] text-xs text-[#545952] dark:text-[#B4BEB8] hover:text-[#113C2D] dark:hover:text-white transition-all shadow-sm"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Active Chat Thread */
        <>
          <div className="flex-1 overflow-y-auto px-2 sm:px-6 py-4">
            <div className="max-w-3xl mx-auto space-y-2">
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  onRetry={
                    onRetryMessage
                      ? (prompt) => onRetryMessage(prompt, message.id)
                      : undefined
                  }
                />
              ))}

              {/* Typing Indicator while waiting for first token */}
              {isStreaming &&
                (messages[messages.length - 1]?.role === "user" ||
                  (messages[messages.length - 1]?.role === "assistant" &&
                    !messages[messages.length - 1]?.content)) && (
                  <div className="flex items-center gap-2 px-4 py-2 text-xs text-[#6D716A] dark:text-[#8E9690]">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#113C2D] dark:bg-[#F6DF6C] animate-bounce" />
                    <div className="w-1.5 h-1.5 rounded-full bg-[#113C2D] dark:bg-[#F6DF6C] animate-bounce [animation-delay:0.2s]" />
                    <div className="w-1.5 h-1.5 rounded-full bg-[#113C2D] dark:bg-[#F6DF6C] animate-bounce [animation-delay:0.4s]" />
                    <span className="ml-1 text-[11px]">
                      {selectedProvider === "ollama"
                        ? `Preparing local ${selectedModel} response (first load on CPU may take a moment)...`
                        : "Analyzing context..."}
                    </span>
                  </div>
                )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          <ChatInput
            onSendMessage={onSendMessage}
            onStopStreaming={onStopStreaming}
            isStreaming={isStreaming}
            onFileUpload={onFileUpload}
            isUploadingDoc={isUploadingDoc}
            attachedDocs={attachedDocs}
            onRemoveDoc={onRemoveDoc}
            centered={false}
          />
        </>
      )}
    </div>
  );
};
