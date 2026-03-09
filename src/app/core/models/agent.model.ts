export type AgentMode = 'agent' | 'langgraph' | 'multi';

export interface AgentRequest {
  query: string;
  workspace_id: number;
}

export interface AgentStep {
  step_number: number;
  thought: string | null;
  action: string | null;
  action_input: unknown;
  observation: string | null;
  is_final: boolean;
  success: boolean;
}

export interface AgentResponse {
  run_id: number;
  query: string;
  status: 'completed' | 'failed' | string;
  final_answer: string | null;
  error: string | null;
  steps: AgentStep[];
  total_steps: number | null;
  total_tokens: number | null;
  created_at: string | null;
  completed_at: string | null;
}

export type MessageRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  mode?: AgentMode;
  response?: AgentResponse;
  responseTimeMs?: number;
  timestamp: Date;
}
