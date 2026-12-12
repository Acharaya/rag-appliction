"use client";

import React, { useState, useRef, useEffect } from "react";
import { CornerDownLeft, Square, Paperclip, Loader2, FileText, X } from "lucide-react";
import { AttachedDocument } from "../lib/types";

interface ChatInputProps {
  onSendMessage: (text: string) => void;
  onStopStreaming: () => void;
  isStreaming: boolean;
  onFileUpload: (file: File) => Promise<void>;
  isUploadingDoc: boolean;
  attachedDocs: AttachedDocument[];
  onRemoveDoc: (docId: string) => Promise<void>;
  centered?: boolean;
  placeholder?: string;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  onStopStreaming,
  isStreaming,
  onFileUpload,
  isUploadingDoc,
  attachedDocs,
  onRemoveDoc,
  centered = false,
  placeholder = "Ask a question about your documents...",
}) => {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-resize textarea height
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
    }
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    onSendMessage(trimmed);
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await onFileUpload(e.target.files[0]);
      e.target.value = "";
    }
  };

  return (
    <div className={centered ? "w-full max-w-[640px] mx-auto" : "w-full max-w-3xl mx-auto px-4 pb-5 pt-2"}>
      {/* Attached Document Chips */}
      {attachedDocs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 mb-2.5 px-0.5">
          {attachedDocs.map((doc) => (
            <div
              key={doc.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EFF4F0] dark:bg-[#192821] border border-[#113C2D]/20 dark:border-[#2C5946] text-xs text-[#113C2D] dark:text-emerald-200"
            >
              <FileText className="w-3.5 h-3.5 text-[#113C2D] dark:text-emerald-400 shrink-0" />
              <span className="truncate max-w-[160px] font-medium">{doc.filename}</span>
              <button
                type="button"
                onClick={() => onRemoveDoc(doc.id)}
                title="Remove document from context"
                className="text-[#5E6E66] hover:text-rose-600 dark:hover:text-rose-400 transition-colors ml-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* White Editorial Input Card with Subtle Forest-Green Border */}
      <div className="relative flex flex-col rounded-xl border border-[#2C5345]/45 dark:border-[#2C5646]/70 bg-white dark:bg-[#171E1B] shadow-[0_2px_12px_rgba(17,60,45,0.05)] focus-within:border-[#113C2D] dark:focus-within:border-[#3A7D65] focus-within:ring-2 focus-within:ring-[#113C2D]/10 transition-all">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={centered ? 2 : 1}
          disabled={isStreaming}
          className="w-full px-4 pt-3.5 pb-2 max-h-40 bg-transparent text-sm text-[#181D1A] dark:text-[#F2EFE9] placeholder-[#7C8078] dark:placeholder-[#7F8882] resize-none focus:outline-none disabled:opacity-60"
        />

        {/* Bottom Controls Bar */}
        <div className="flex items-center justify-between px-3 pb-2.5 pt-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".pdf,.docx,.txt,.md,.markdown,.csv,.json"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingDoc || isStreaming}
              title="Attach document (PDF, DOCX, TXT, MD, CSV, JSON)"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs text-[#5E635C] dark:text-[#969F99] hover:text-[#113C2D] dark:hover:text-white hover:bg-[#F3F0E9] dark:hover:bg-[#212C27] transition-colors disabled:opacity-50 shrink-0"
            >
              {isUploadingDoc ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#113C2D] dark:text-emerald-400" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Paperclip className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Attach</span>
                </>
              )}
            </button>

            <span className="text-[11px] text-[#7D827B] dark:text-[#7E8680] truncate">
              Enter to send · Shift + Enter for a new line
            </span>
          </div>

          {/* Submit (Return Arrow) or Stop Generating */}
          <div className="flex items-center shrink-0">
            {isStreaming ? (
              <button
                type="button"
                onClick={onStopStreaming}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-medium shadow-sm transition-colors"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Stop generating</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSend}
                disabled={!input.trim()}
                title="Send message"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#113C2D] hover:bg-[#174F3B] dark:bg-[#1B5C45] dark:hover:bg-[#237457] text-white disabled:bg-[#C6CDC9] dark:disabled:bg-[#232D28] disabled:text-white/80 dark:disabled:text-[#637069] transition-colors"
              >
                <CornerDownLeft className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
