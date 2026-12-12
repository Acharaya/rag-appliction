"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Cpu, Sparkles, Check, AlertCircle, RefreshCw } from "lucide-react";
import { ModelsResponse } from "../lib/types";

interface ModelSelectorProps {
  modelsData: ModelsResponse | null;
  selectedProvider: "openai" | "ollama";
  selectedModel: string;
  onSelect: (provider: "openai" | "ollama", model: string) => void;
  onRefresh: () => void;
  isLoading?: boolean;
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  modelsData,
  selectedProvider,
  selectedModel,
  onSelect,
  onRefresh,
  isLoading = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const openaiModels = modelsData?.models.filter((m) => m.provider === "openai") || [];
  const ollamaModels = modelsData?.models.filter((m) => m.provider === "ollama") || [];
  const isCurrentOllama = selectedProvider === "ollama";

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Pill Trigger */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#DED8CB] dark:border-[#24302A] bg-white/90 dark:bg-[#171E1B] text-xs font-medium text-[#2A302C] dark:text-[#E5E2DC] shadow-sm hover:border-[#113C2D]/50 dark:hover:border-[#34785E] transition-colors focus:outline-none"
      >
        {isCurrentOllama ? (
          <Cpu className="w-3.5 h-3.5 text-[#113C2D] dark:text-emerald-400" />
        ) : (
          <Sparkles className="w-3.5 h-3.5 text-[#113C2D] dark:text-[#F6DF6C]" />
        )}

        <div className="flex items-center gap-1">
          <span className="text-[#6D716A] dark:text-[#969F99]">
            {isCurrentOllama ? "Ollama" : "OpenAI"}
          </span>
          <span className="text-[#C7C1B5] dark:text-[#3D4B43]">/</span>
          <span className="truncate max-w-[110px] sm:max-w-[160px] font-semibold text-[#181D1A] dark:text-white">
            {selectedModel}
          </span>
        </div>

        <ChevronDown
          className={`w-3.5 h-3.5 text-[#7A7E77] transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-[#DFDAD0] dark:border-[#25312B] bg-white dark:bg-[#161D1A] shadow-xl z-50 p-2 text-[#181D1A] dark:text-[#F2EFE9]">
          {/* Header */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-[#EFECE4] dark:border-[#232D28] mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7A7E77] dark:text-[#8E9690]">
              Model Provider
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onRefresh();
              }}
              disabled={isLoading}
              title="Refresh available models"
              className="p-1 rounded text-[#7A7E77] hover:text-[#113C2D] dark:hover:text-white transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            </button>
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto px-1">
            {/* OpenAI Section */}
            <div>
              <div className="flex items-center justify-between px-2 py-1 mb-1">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#113C2D] dark:text-[#F6DF6C]">
                  <Sparkles className="w-3.5 h-3.5" /> OpenAI (Cloud)
                </span>
                {modelsData?.openai_configured ? (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E3EFE9] text-[#113C2D] dark:bg-[#1A4333] dark:text-emerald-300 font-medium">
                    Configured
                  </span>
                ) : (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FCF3CF] text-[#7D6608] dark:bg-amber-950/60 dark:text-amber-300 font-medium">
                    No Key in .env
                  </span>
                )}
              </div>

              <div className="space-y-1">
                {openaiModels.map((m) => {
                  const isSelected = selectedProvider === "openai" && selectedModel === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        onSelect("openai", m.id);
                        setIsOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-xs transition-colors ${
                        isSelected
                          ? "bg-[#EFF5F1] dark:bg-[#1B2C24] text-[#113C2D] dark:text-emerald-200 font-medium border border-[#113C2D]/25 dark:border-[#2C5B47]"
                          : "hover:bg-[#F5F2EB] dark:hover:bg-[#1E2622] text-[#353A36] dark:text-[#D5DDD8]"
                      }`}
                    >
                      <div>
                        <div className="font-semibold">{m.name}</div>
                        {m.description && (
                          <div className="text-[11px] text-[#6D716A] dark:text-[#8E9690]">{m.description}</div>
                        )}
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-[#113C2D] dark:text-emerald-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ollama Section */}
            <div className="pt-2 border-t border-[#EFECE4] dark:border-[#232D28]">
              <div className="flex items-center justify-between px-2 py-1 mb-1">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#113C2D] dark:text-emerald-400">
                  <Cpu className="w-3.5 h-3.5" /> Ollama (Local)
                </span>
                {modelsData?.ollama_online ? (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E3EFE9] text-[#113C2D] dark:bg-[#1A4333] dark:text-emerald-300 font-medium">
                    Online
                  </span>
                ) : (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 font-medium">
                    Offline
                  </span>
                )}
              </div>

              {!modelsData?.ollama_online ? (
                <div className="p-2.5 rounded-lg bg-[#FDF2F2] dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-xs text-rose-800 dark:text-rose-300">
                  <div className="flex items-start gap-1.5 font-medium mb-1">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>Ollama is not running</span>
                  </div>
                  <p className="text-[11px] text-[#5C615A] dark:text-[#9AA39D] pl-5">
                    Start local Ollama service:
                    <code className="block mt-1 p-1.5 bg-white dark:bg-[#101513] rounded font-mono text-[10px] text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-900">
                      ollama serve
                    </code>
                  </p>
                </div>
              ) : ollamaModels.length === 0 ? (
                <div className="p-2.5 rounded-lg bg-[#FEF9E7] dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 text-xs text-amber-900 dark:text-amber-300">
                  <p className="font-medium mb-1">No local models found in Ollama.</p>
                  <p className="text-[11px] text-[#5C615A] dark:text-[#9AA39D]">
                    Pull a model via terminal:
                    <code className="block mt-1 p-1.5 bg-white dark:bg-[#101513] rounded font-mono text-[10px] text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-900">
                      ollama pull llama3
                    </code>
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {ollamaModels.map((m) => {
                    const isSelected = selectedProvider === "ollama" && selectedModel === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => {
                          onSelect("ollama", m.id);
                          setIsOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-xs transition-colors ${
                          isSelected
                            ? "bg-[#EFF5F1] dark:bg-[#1B2C24] text-[#113C2D] dark:text-emerald-200 font-medium border border-[#113C2D]/25 dark:border-[#2C5B47]"
                            : "hover:bg-[#F5F2EB] dark:hover:bg-[#1E2622] text-[#353A36] dark:text-[#D5DDD8]"
                        }`}
                      >
                        <div>
                          <div className="font-semibold font-mono">{m.id}</div>
                          <div className="text-[11px] text-[#6D716A] dark:text-[#8E9690]">
                            {m.size ? `Size: ${m.size}` : "Local Model"}
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-[#113C2D] dark:text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
