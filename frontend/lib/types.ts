export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
  provider?: string;
  model?: string;
  isStreaming?: boolean;
  isError?: boolean;
  retryPrompt?: string;
}

export interface AttachedDocument {
  id: string;
  session_id?: string | null;
  filename: string;
  file_type: string;
  file_size: number;
  created_at: string;
}

export interface Session {
  id: string;
  title: string;
  summary?: string | null;
  created_at: string;
  updated_at: string;
  message_count: number;
  document_count: number;
}

export interface SessionDetail extends Session {
  messages: Message[];
  documents: AttachedDocument[];
}

export interface ModelOption {
  id: string;
  name: string;
  provider: "openai" | "ollama";
  description?: string;
  available: boolean;
  size?: string;
}

export interface ModelsResponse {
  models: ModelOption[];
  ollama_online: boolean;
  openai_configured: boolean;
  error_message?: string | null;
}

export interface ChatRequestPayload {
  session_id: string;
  message: string;
  provider: "openai" | "ollama";
  model: string;
}

export interface AuthUser {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}
