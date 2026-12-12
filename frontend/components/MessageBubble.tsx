"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { User, Copy, Check, Sparkles, Cpu, AlertTriangle, RotateCcw } from "lucide-react";
import { Message } from "../lib/types";
import { BrandLogo } from "./BrandLogo";

interface MessageBubbleProps {
  message: Message;
  onRetry?: (prompt: string) => void;
}

function getFriendlyErrorInfo(rawError: string): { title: string; detail: string; tip: string } {
  const lower = rawError.toLowerCase();
  if (lower.includes("timed out") || lower.includes("timeout")) {
    return {
      title: "The AI model took too long to respond",
      detail: rawError,
      tip: "Tip: Local models running on CPU can take extra time on the first prompt or large documents. Clicking Retry is usually much faster now that the model is warm.",
    };
  }
  if (lower.includes("offline") || lower.includes("unreachable") || lower.includes("ollama")) {
    return {
      title: "Local Ollama service isn't reachable",
      detail: rawError,
      tip: "Tip: Open the Ollama app or run 'ollama serve' in your terminal, or switch to OpenAI using the model selector in the top right.",
    };
  }
  if (lower.includes("api key") || lower.includes("openai_api_key")) {
    return {
      title: "OpenAI API key needs attention",
      detail: rawError,
      tip: "Tip: Add your OPENAI_API_KEY in backend/.env, or switch to a local Ollama model in the top-right dropdown.",
    };
  }
  if (lower.includes("network") || lower.includes("failed to fetch")) {
    return {
      title: "Connection to the backend failed",
      detail: "Unable to reach the API server. Please make sure the FastAPI backend is running on port 8000.",
      tip: "Tip: Check your backend terminal, then click Retry.",
    };
  }
  return {
    title: "We couldn't complete this response",
    detail: rawError,
    tip: "Tip: Please try again, or switch models in the top-right selector.",
  };
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onRetry }) => {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formattedTime = new Date(message.timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div
      className={`group flex gap-3 sm:gap-3.5 px-2 sm:px-3 py-3 transition-colors ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      {/* Assistant Logo Avatar */}
      {!isUser && <BrandLogo size="sm" />}

      {/* Content Column */}
      <div className={`flex flex-col max-w-[88%] sm:max-w-[82%] ${isUser ? "items-end" : "items-start"}`}>
        {/* Meta Row */}
        <div className="flex items-center gap-2 mb-1 text-[11px] text-[#7D827B] dark:text-[#8E9690]">
          <span className="font-medium text-[#3F4440] dark:text-[#D5DDD8]">
            {isUser ? "You" : "RAG Assistant"}
          </span>

          {!isUser && message.model && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#EFECE3] dark:bg-[#1A2420] font-mono text-[10px] text-[#454A46] dark:text-[#A9B5AE]">
              {message.provider === "ollama" ? (
                <Cpu className="w-2.5 h-2.5 text-[#113C2D] dark:text-emerald-400" />
              ) : (
                <Sparkles className="w-2.5 h-2.5 text-[#113C2D] dark:text-[#F6DF6C]" />
              )}
              {message.model}
            </span>
          )}

          <span>{formattedTime}</span>
        </div>

        {/* Message Card */}
        {message.isError ? (
          (() => {
            const info = getFriendlyErrorInfo(message.content);
            return (
              <div className="w-full rounded-2xl rounded-tl-sm border border-amber-300/80 dark:border-amber-800/70 bg-[#FFFDF6] dark:bg-[#1D1B14] px-4 py-3.5 shadow-sm text-sm">
                <div className="flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#FDF3CF] dark:bg-amber-900/50 text-[#9A7109] dark:text-[#F6DF6C] flex items-center justify-center shrink-0 mt-0.5">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-[#181D1A] dark:text-[#F2EFE9] text-sm">
                      {info.title}
                    </h4>
                    <p className="text-xs text-[#545952] dark:text-[#B4BEB8] mt-1 leading-relaxed">
                      {info.detail}
                    </p>
                    <p className="text-[11px] text-[#7A7E77] dark:text-[#969F99] mt-2 leading-relaxed">
                      {info.tip}
                    </p>

                    {message.retryPrompt && onRetry && (
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => onRetry(message.retryPrompt!)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#113C2D] hover:bg-[#18523E] dark:bg-[#1B5943] dark:hover:bg-[#237054] text-white text-xs font-medium transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Retry</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()
        ) : (
        <div
          className={`relative px-4 py-3 rounded-2xl text-sm leading-relaxed ${
            isUser
              ? "bg-[#113C2D] dark:bg-[#1B5943] text-white rounded-br-sm shadow-sm"
              : "bg-white dark:bg-[#171E1B] border border-[#E6E1D6] dark:border-[#24302A] text-[#181D1A] dark:text-[#F2EFE9] rounded-tl-sm shadow-sm w-full"
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          ) : (
            <div
              className={`max-w-none break-words text-[#181D1A] dark:text-[#F2EFE9] space-y-2.5 ${
                message.isStreaming ? "streaming-cursor" : ""
              }`}
            >
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h1: ({ children }: any) => (
                    <h1 className="font-editorial text-xl font-semibold text-[#181D1A] dark:text-white mt-3 mb-1.5">
                      {children}
                    </h1>
                  ),
                  h2: ({ children }: any) => (
                    <h2 className="font-editorial text-lg font-semibold text-[#181D1A] dark:text-white mt-3 mb-1">
                      {children}
                    </h2>
                  ),
                  h3: ({ children }: any) => (
                    <h3 className="text-sm font-semibold text-[#113C2D] dark:text-emerald-300 mt-2.5 mb-1">
                      {children}
                    </h3>
                  ),
                  p: ({ children }: any) => <p className="leading-relaxed">{children}</p>,
                  ul: ({ children }: any) => <ul className="list-disc pl-5 space-y-1">{children}</ul>,
                  ol: ({ children }: any) => <ol className="list-decimal pl-5 space-y-1">{children}</ol>,
                  li: ({ children }: any) => <li className="leading-relaxed">{children}</li>,
                  blockquote: ({ children }: any) => (
                    <blockquote className="border-l-2 border-[#113C2D] dark:border-[#F6DF6C] pl-3 py-0.5 italic text-[#545952] dark:text-[#B4BEB8] bg-[#F8F5EE] dark:bg-[#1D2521] rounded-r-md">
                      {children}
                    </blockquote>
                  ),
                  a: ({ href, children }: any) => (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#113C2D] dark:text-[#F6DF6C] underline underline-offset-2 hover:opacity-80"
                    >
                      {children}
                    </a>
                  ),
                  strong: ({ children }: any) => (
                    <strong className="font-semibold text-[#181D1A] dark:text-white">{children}</strong>
                  ),
                  code({ node, inline, className, children, ...props }: any) {
                    const match = /language-(\w+)/.exec(className || "");
                    const codeText = String(children).replace(/\n$/, "");

                    if (!inline && match) {
                      return (
                        <div className="relative my-3 rounded-lg overflow-hidden border border-[#2B3731] bg-[#141A17] text-[#EEF1EF] text-xs">
                          <div className="flex items-center justify-between px-3 py-1.5 bg-[#1B2420] border-b border-[#2B3731] text-[11px] font-mono text-[#9AA6A0]">
                            <span>{match[1]}</span>
                            <button
                              onClick={() => navigator.clipboard.writeText(codeText)}
                              className="flex items-center gap-1 hover:text-white transition-colors"
                              title="Copy code"
                            >
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </button>
                          </div>
                          <div className="p-3 overflow-x-auto font-mono text-xs">
                            <code className={className} {...props}>
                              {children}
                            </code>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <code
                        className="px-1.5 py-0.5 rounded bg-[#F1EDE4] dark:bg-[#222D28] text-[#113C2D] dark:text-[#F6DF6C] font-mono text-xs"
                        {...props}
                      >
                        {children}
                      </code>
                    );
                  },
                  table({ children }: any) {
                    return (
                      <div className="overflow-x-auto my-3 border border-[#E4DFD4] dark:border-[#26322C] rounded-lg">
                        <table className="min-w-full divide-y divide-[#E4DFD4] dark:divide-[#26322C] text-xs">
                          {children}
                        </table>
                      </div>
                    );
                  },
                  th({ children }: any) {
                    return (
                      <th className="px-3 py-2 bg-[#F5F2EB] dark:bg-[#1E2723] font-semibold text-left">
                        {children}
                      </th>
                    );
                  },
                  td({ children }: any) {
                    return (
                      <td className="px-3 py-2 border-t border-[#ECE8DE] dark:border-[#222D28]">
                        {children}
                      </td>
                    );
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>
        )}

        {/* Copy Button */}
        {!isUser && !message.isStreaming && !message.isError && message.content && (
          <div className="opacity-0 group-hover:opacity-100 transition-opacity mt-1 flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-[11px] text-[#7D827B] hover:text-[#113C2D] dark:hover:text-white transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-[#113C2D] dark:text-emerald-400" />
                  <span className="text-[#113C2D] dark:text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy response</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* User Avatar */}
      {isUser && (
        <div className="shrink-0 w-7 h-7 rounded-lg bg-[#EAE6DC] dark:bg-[#1E2723] text-[#454A46] dark:text-[#D5DDD8] flex items-center justify-center border border-[#DDD7CA] dark:border-[#2B3731]">
          <User className="w-3.5 h-3.5" />
        </div>
      )}
    </div>
  );
};
