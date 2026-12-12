"use client";

import React, { useRef, useState } from "react";
import {
  UploadCloud,
  FileText,
  Trash2,
  MessageSquare,
  Loader2,
  FileSpreadsheet,
  FileCode,
  File,
  PanelLeft,
} from "lucide-react";
import { AttachedDocument } from "../lib/types";
import { ModelSelector } from "./ModelSelector";
import { ModelsResponse } from "../lib/types";

interface DocumentsViewProps {
  documents: AttachedDocument[];
  isUploadingDoc: boolean;
  onUploadDocument: (file: File) => Promise<void>;
  onDeleteDocument: (docId: string) => Promise<void>;
  onOpenChatForSession: (sessionId: string) => void;
  onToggleSidebar: () => void;
  modelsData: ModelsResponse | null;
  selectedProvider: "openai" | "ollama";
  selectedModel: string;
  onSelectModel: (provider: "openai" | "ollama", model: string) => void;
  onRefreshModels: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileIcon(fileType: string) {
  const t = fileType.toLowerCase();
  if (t === "csv") return <FileSpreadsheet className="w-5 h-5 text-[#113C2D] dark:text-emerald-400" />;
  if (t === "json" || t === "md" || t === "markdown")
    return <FileCode className="w-5 h-5 text-[#113C2D] dark:text-emerald-400" />;
  if (t === "pdf" || t === "docx")
    return <FileText className="w-5 h-5 text-[#113C2D] dark:text-emerald-400" />;
  return <File className="w-5 h-5 text-[#113C2D] dark:text-emerald-400" />;
}

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  documents,
  isUploadingDoc,
  onUploadDocument,
  onDeleteDocument,
  onOpenChatForSession,
  onToggleSidebar,
  modelsData,
  selectedProvider,
  selectedModel,
  onSelectModel,
  onRefreshModels,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    await onUploadDocument(files[0]);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#FBF9F5] dark:bg-[#101513] overflow-hidden">
      {/* Top Minimal Bar */}
      <header className="flex items-center justify-between px-4 sm:px-6 py-3 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-1.5 rounded-lg border border-[#E0DBD0] dark:border-[#24302A] text-[#454A46] dark:text-[#B9C1BC]"
            title="Toggle sidebar"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-medium text-[#6D716A] dark:text-[#8E9690]">
            Knowledge Base
          </span>
        </div>

        <ModelSelector
          modelsData={modelsData}
          selectedProvider={selectedProvider}
          selectedModel={selectedModel}
          onSelect={onSelectModel}
          onRefresh={onRefreshModels}
        />
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
        <div className="max-w-3xl mx-auto">
          <div className="mb-6">
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#181D1A] dark:text-[#F2EFE9] tracking-tight">
              Your{" "}
              <span className="relative inline-block px-0.5">
                <span className="relative z-10">documents</span>
                <span className="absolute left-0 right-0 bottom-1 h-3 bg-[#F6DF6C] dark:bg-[#F6DF6C]/35 -z-0" />
              </span>
            </h1>
            <p className="text-sm text-[#6B6F68] dark:text-[#9AA39D] mt-1.5">
              Upload PDFs, Word documents, Markdown, CSV, or plain text files to query and analyze.
            </p>
          </div>

          {/* Drag & Drop Upload Area */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={async (e) => {
              e.preventDefault();
              setIsDragging(false);
              await handleFiles(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`mb-8 rounded-xl border-2 border-dashed p-7 text-center cursor-pointer transition-all ${
              isDragging
                ? "border-[#113C2D] bg-[#EFF5F1] dark:bg-[#192821]"
                : "border-[#D7D1C3] dark:border-[#293630] bg-white dark:bg-[#161D1A] hover:border-[#113C2D]/60 dark:hover:border-[#3A7D65]"
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={async (e) => {
                await handleFiles(e.target.files);
                e.target.value = "";
              }}
              accept=".pdf,.docx,.txt,.md,.markdown,.csv,.json"
              className="hidden"
            />
            {isUploadingDoc ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="w-7 h-7 animate-spin text-[#113C2D] dark:text-emerald-400" />
                <span className="text-sm font-medium text-[#181D1A] dark:text-[#F2EFE9]">
                  Extracting text and indexing document...
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1.5">
                <div className="w-10 h-10 rounded-lg bg-[#EFF4F0] dark:bg-[#1B2B23] flex items-center justify-center mb-1">
                  <UploadCloud className="w-5 h-5 text-[#113C2D] dark:text-emerald-400" />
                </div>
                <span className="text-sm font-medium text-[#181D1A] dark:text-[#F2EFE9]">
                  Click to upload or drag and drop
                </span>
                <span className="text-xs text-[#7A7E77] dark:text-[#8E9690]">
                  PDF, DOCX, TXT, MD, CSV, JSON (max 25MB)
                </span>
              </div>
            )}
          </div>

          {/* Document List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#7A7D75] dark:text-[#8E9690]">
                Uploaded Files ({documents.length})
              </h2>
            </div>

            {documents.length === 0 ? (
              <div className="rounded-xl border border-[#E5E0D4] dark:border-[#222D28] bg-white/70 dark:bg-[#151B18] p-8 text-center">
                <p className="text-sm text-[#6D716A] dark:text-[#969F99]">
                  No documents uploaded yet. Upload your first document above to start asking questions.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#E5E0D4] dark:border-[#222D28] bg-white dark:bg-[#161D1A] hover:border-[#C9C2B2] dark:hover:border-[#32423A] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-[#F3F0E9] dark:bg-[#1D2823] flex items-center justify-center shrink-0">
                        {getFileIcon(doc.file_type)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#181D1A] dark:text-[#F2EFE9] truncate">
                          {doc.filename}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[#7A7E77] dark:text-[#8E9690] mt-0.5">
                          <span className="uppercase font-mono text-[10px] px-1.5 py-0.2 rounded bg-[#F3F0E9] dark:bg-[#212C27]">
                            {doc.file_type}
                          </span>
                          <span>{formatBytes(doc.file_size)}</span>
                          <span>•</span>
                          <span>{new Date(doc.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {doc.session_id && (
                        <button
                          onClick={() => onOpenChatForSession(doc.session_id!)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#113C2D] hover:bg-[#18523E] dark:bg-[#1B5943] dark:hover:bg-[#237155] text-white text-xs font-medium transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Ask in chat</span>
                        </button>
                      )}
                      <button
                        onClick={() => {
                          if (confirm(`Delete "${doc.filename}"?`)) {
                            onDeleteDocument(doc.id);
                          }
                        }}
                        title="Delete document"
                        className="p-2 rounded-lg text-[#7A7E77] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
