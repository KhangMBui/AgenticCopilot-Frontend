import {
  Component,
  inject,
  input,
  signal,
  ElementRef,
  viewChild,
  AfterViewChecked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatDividerModule } from '@angular/material/divider';

import { AgentApiService } from '../../core/api/agent-api.service';
import { Workspace } from '../../core/models/workspace.model';
import { AgentMode, ChatMessage } from '../../core/models/agent.model';
import { mapApiError } from '../../core/api/error-mapper';

const MODE_META: Record<AgentMode, { label: string; color: string; icon: string }> = {
  agent:     { label: '/agent',           color: '#6366f1', icon: 'psychology' },
  langgraph: { label: '/agent/langgraph', color: '#8b5cf6', icon: 'account_tree' },
  multi:     { label: '/agent/multi',     color: '#ec4899', icon: 'hub' },
};

@Component({
  selector: 'app-chat-panel',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatExpansionModule,
    MatDividerModule,
  ],
  template: `
    <mat-card class="chat-card">
      <mat-card-content class="chat-content">

        <!-- Title bar -->
        <div class="chat-header">
          <div class="chat-header-left">
            <div class="chat-icon-wrap">
              <mat-icon>chat</mat-icon>
            </div>
            <div>
              <div class="chat-title">Chat</div>
              @if (activeWorkspace()) {
                <div class="chat-subtitle">{{ activeWorkspace()!.name }}</div>
              } @else {
                <div class="chat-subtitle no-ws">No workspace selected</div>
              }
            </div>
          </div>
          @if (messages().length > 0) {
            <span class="msg-count">{{ messages().length }} messages</span>
          }
        </div>

        <!-- Message list -->
        <div class="message-list" #messageList>
          @if (messages().length === 0) {
            <div class="empty-chat">
              <div class="empty-icon-wrap">
                <mat-icon>auto_awesome</mat-icon>
              </div>
              <p class="empty-title">How can I help you?</p>
              <p class="empty-sub">Select a workspace, pick an agent mode, and ask anything.</p>
              <div class="mode-pills">
                @for (entry of modeEntries; track entry.mode) {
                  <div class="mode-pill" [style.background]="entry.color + '18'" [style.color]="entry.color" [style.borderColor]="entry.color + '40'">
                    <mat-icon>{{ entry.icon }}</mat-icon>
                    {{ entry.label }}
                  </div>
                }
              </div>
            </div>
          }

          @for (msg of messages(); track msg.id) {
            <div class="msg-row fade-in-up" [class.msg-row--user]="msg.role === 'user'" [class.msg-row--assistant]="msg.role === 'assistant'">

              @if (msg.role === 'user') {
                <div class="bubble user-bubble">
                  <div class="bubble-text">{{ msg.content }}</div>
                  <div class="bubble-meta">
                    <span>{{ msg.timestamp | date:'HH:mm:ss' }}</span>
                    <span class="mode-tag" [style.background]="modeColor(msg.mode!) + '30'" [style.color]="modeColor(msg.mode!)">
                      <mat-icon>{{ modeIcon(msg.mode!) }}</mat-icon>
                      {{ modeLabel(msg.mode!) }}
                    </span>
                  </div>
                </div>
                <div class="avatar user-avatar">
                  <mat-icon>person</mat-icon>
                </div>
              }

              @if (msg.role === 'assistant') {
                <div class="avatar assistant-avatar" [style.background]="'linear-gradient(135deg,' + modeColor(msg.mode!) + ',' + modeColor(msg.mode!) + 'cc)'">
                  <mat-icon>{{ modeIcon(msg.mode!) }}</mat-icon>
                </div>
                <div class="bubble assistant-bubble">

                  @if (msg.response?.status === 'failed') {
                    <div class="answer-error">
                      <mat-icon>error_outline</mat-icon>
                      <span>{{ msg.response?.error || 'Agent returned an error.' }}</span>
                    </div>
                  } @else {
                    <div class="bubble-text">{{ msg.content }}</div>
                  }

                  <div class="bubble-meta">
                    <span>{{ msg.timestamp | date:'HH:mm:ss' }}</span>
                    @if (msg.responseTimeMs !== undefined) {
                      <span class="meta-chip meta-chip--time">
                        <mat-icon>schedule</mat-icon>
                        {{ msg.responseTimeMs }} ms
                      </span>
                    }
                    @if (msg.response?.total_tokens) {
                      <span class="meta-chip meta-chip--tokens">
                        <mat-icon>token</mat-icon>
                        {{ msg.response!.total_tokens }} tok
                      </span>
                    }
                    @if (msg.response?.total_steps) {
                      <span class="meta-chip meta-chip--steps">
                        <mat-icon>stairs</mat-icon>
                        {{ msg.response!.total_steps }} steps
                      </span>
                    }
                  </div>

                  @if (msg.response?.steps?.length) {
                    <mat-expansion-panel class="trace-panel" hideToggle>
                      <mat-expansion-panel-header>
                        <mat-panel-title class="trace-panel-title">
                          <mat-icon>account_tree</mat-icon>
                          Execution Trace
                          <span class="trace-count">{{ msg.response!.steps.length }}</span>
                        </mat-panel-title>
                      </mat-expansion-panel-header>

                      <div class="trace-body">
                        @for (step of msg.response!.steps; track step.step_number) {
                          <div class="trace-step" [class.trace-step--final]="step.is_final" [class.trace-step--fail]="!step.success">
                            <div class="step-header">
                              <div class="step-num" [class.step-num--final]="step.is_final" [class.step-num--fail]="!step.success">
                                {{ step.step_number }}
                              </div>
                              @if (step.action) {
                                <div class="step-action">
                                  <mat-icon>bolt</mat-icon>
                                  {{ step.action }}
                                </div>
                              }
                              <div class="step-status" [class.step-status--ok]="step.success" [class.step-status--fail]="!step.success">
                                <mat-icon>{{ step.success ? 'check_circle' : 'cancel' }}</mat-icon>
                                {{ step.is_final ? 'final' : (step.success ? 'ok' : 'failed') }}
                              </div>
                            </div>
                            @if (step.thought) {
                              <div class="step-field step-field--thought">
                                <span class="field-label"><mat-icon>psychology</mat-icon>Thought</span>
                                <span class="field-val">{{ step.thought }}</span>
                              </div>
                            }
                            @if (step.action_input !== null && step.action_input !== undefined) {
                              <div class="step-field step-field--input">
                                <span class="field-label"><mat-icon>input</mat-icon>Input</span>
                                <code class="field-code">{{ formatInput(step.action_input) }}</code>
                              </div>
                            }
                            @if (step.observation) {
                              <div class="step-field step-field--obs">
                                <span class="field-label"><mat-icon>visibility</mat-icon>Observation</span>
                                <span class="field-val">{{ step.observation }}</span>
                              </div>
                            }
                          </div>
                        }
                      </div>
                    </mat-expansion-panel>
                  }

                </div>
              }

            </div>
          }

          @if (loading()) {
            <div class="msg-row msg-row--assistant fade-in-up">
              <div class="avatar assistant-avatar typing-avatar">
                <mat-spinner diameter="18" strokeWidth="2" />
              </div>
              <div class="bubble assistant-bubble typing-bubble">
                <div class="typing-dots">
                  <span></span><span></span><span></span>
                </div>
                <span class="typing-label">Thinking…</span>
              </div>
            </div>
          }

        </div>

        <!-- Error bar -->
        @if (error()) {
          <div class="chat-error fade-in-up">
            <mat-icon>warning_amber</mat-icon>
            {{ error() }}
            <button mat-icon-button class="err-close" (click)="error.set(null)"><mat-icon>close</mat-icon></button>
          </div>
        }

        <!-- Input area -->
        <div class="input-area" [class.input-area--disabled]="!activeWorkspace()">

          <div class="mode-selector">
            @for (entry of modeEntries; track entry.mode) {
              <button
                class="mode-btn"
                [class.mode-btn--active]="selectedMode === entry.mode"
                [style.--mode-c]="entry.color"
                (click)="selectedMode = entry.mode"
                [matTooltip]="entry.label"
              >
                <mat-icon>{{ entry.icon }}</mat-icon>
                <span>{{ entry.mode }}</span>
              </button>
            }
          </div>

          <div class="input-row">
            <div class="textarea-wrap">
              <textarea
                class="chat-textarea"
                [(ngModel)]="queryText"
                [disabled]="loading() || !activeWorkspace()"
                (keydown)="onKeydown($event)"
                rows="1"
                placeholder="{{ activeWorkspace() ? 'Ask a question… (Enter to send, Shift+Enter for newline)' : 'Select a workspace first' }}"
              ></textarea>
            </div>
            <button
              class="send-btn"
              [class.send-btn--ready]="!!queryText.trim() && !!activeWorkspace() && !loading()"
              [disabled]="loading() || !activeWorkspace() || !queryText.trim()"
              (click)="send()"
              [matTooltip]="'Send (Enter)'"
            >
              @if (loading()) {
                <mat-spinner diameter="20" strokeWidth="2" />
              } @else {
                <mat-icon>send</mat-icon>
              }
            </button>
          </div>

          @if (!activeWorkspace()) {
            <p class="no-ws-hint">Select a workspace to start chatting</p>
          }

        </div>

      </mat-card-content>
    </mat-card>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; height: 100%; }

    .chat-card {
      display: flex; flex-direction: column; height: 100%;
      background: #fff;
    }
    mat-card-content.chat-content {
      display: flex; flex-direction: column; flex: 1;
      overflow: hidden; padding: 0 !important;
    }

    /* ── Chat header ──────────────────────────────────────────────── */
    .chat-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 18px 20px 14px; border-bottom: 1px solid #f1f5f9; flex-shrink: 0;
    }
    .chat-header-left { display: flex; align-items: center; gap: 12px; }
    .chat-icon-wrap {
      width: 40px; height: 40px; border-radius: 12px;
      background: linear-gradient(135deg, #6366f1, #ec4899);
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 12px rgba(99,102,241,.35);
    }
    .chat-icon-wrap mat-icon { color: #fff; font-size: 20px; height: 20px; width: 20px; }
    .chat-title { font-size: 15px; font-weight: 700; color: #1e293b; line-height: 1.2; }
    .chat-subtitle { font-size: 11px; color: #94a3b8; font-weight: 500; }
    .chat-subtitle.no-ws { color: #f59e0b; }
    .msg-count { font-size: 11px; font-weight: 600; color: #94a3b8; background: #f1f5f9; padding: 3px 10px; border-radius: 20px; }

    /* ── Message list ─────────────────────────────────────────────── */
    .message-list {
      flex: 1; overflow-y: auto; padding: 20px;
      display: flex; flex-direction: column; gap: 20px;
    }

    /* Empty state */
    .empty-chat {
      flex: 1; display: flex; flex-direction: column; align-items: center;
      justify-content: center; padding: 32px; text-align: center; gap: 10px;
    }
    .empty-icon-wrap {
      width: 64px; height: 64px; border-radius: 20px; margin-bottom: 8px;
      background: linear-gradient(135deg, #6366f1, #8b5cf6, #ec4899);
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 8px 24px rgba(99,102,241,.3);
      mat-icon { font-size: 32px; height: 32px; width: 32px; color: #fff; }
    }
    .empty-title { font-size: 18px; font-weight: 700; color: #1e293b; margin: 0; }
    .empty-sub { font-size: 13px; color: #94a3b8; margin: 0; }
    .mode-pills { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; margin-top: 8px; }
    .mode-pill {
      display: flex; align-items: center; gap: 5px;
      padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;
      border: 1.5px solid transparent;
      mat-icon { font-size: 14px; height: 14px; width: 14px; }
    }

    /* Message rows */
    .msg-row {
      display: flex; align-items: flex-end; gap: 10px;
      animation: fade-in-up .2s ease both;
    }
    .msg-row--user { flex-direction: row-reverse; }

    .avatar {
      width: 32px; height: 32px; border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      mat-icon { font-size: 16px; height: 16px; width: 16px; color: #fff; }
    }
    .user-avatar { background: linear-gradient(135deg, #334155, #475569); }
    .assistant-avatar { background: linear-gradient(135deg, #6366f1, #8b5cf6); }
    .typing-avatar { background: linear-gradient(135deg, #e2e8f0, #f1f5f9); }
    .typing-avatar mat-spinner { --mdc-circular-progress-active-indicator-color: #6366f1; }

    /* Bubbles */
    .bubble {
      max-width: 74%; padding: 12px 16px; border-radius: 16px;
      word-break: break-word; line-height: 1.55;
    }
    .user-bubble {
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 60%, #a855f7 100%);
      color: #fff; border-bottom-right-radius: 4px;
      box-shadow: 0 4px 16px rgba(99,102,241,.35);
    }
    .assistant-bubble {
      background: #f8fafc; color: #1e293b;
      border: 1.5px solid #e2e8f0; border-bottom-left-radius: 4px;
      box-shadow: var(--shadow-sm);
    }

    .bubble-text { margin: 0 0 8px; white-space: pre-wrap; font-size: 14px; }
    .bubble-meta {
      display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
      font-size: 11px;
    }
    .user-bubble .bubble-meta { color: rgba(255,255,255,.65); }
    .assistant-bubble .bubble-meta { color: #94a3b8; }

    .mode-tag {
      display: inline-flex; align-items: center; gap: 3px;
      padding: 2px 8px; border-radius: 20px; font-weight: 600; font-size: 10px;
      mat-icon { font-size: 11px; height: 11px; width: 11px; }
    }
    .meta-chip {
      display: inline-flex; align-items: center; gap: 3px;
      padding: 2px 7px; border-radius: 20px; font-weight: 600;
      mat-icon { font-size: 11px; height: 11px; width: 11px; }
    }
    .meta-chip--time   { background: rgba(99,102,241,.1);  color: #6366f1; }
    .meta-chip--tokens { background: rgba(16,185,129,.1);  color: #059669; }
    .meta-chip--steps  { background: rgba(245,158,11,.1);  color: #d97706; }

    .answer-error {
      display: flex; align-items: center; gap: 8px;
      background: #fef2f2; color: #dc2626; border: 1px solid #fecaca;
      padding: 10px 12px; border-radius: 10px; font-size: 13px;
      mat-icon { font-size: 18px; height: 18px; width: 18px; flex-shrink: 0; }
    }

    /* Typing */
    .typing-bubble {
      display: flex; align-items: center; gap: 10px;
      padding: 12px 16px; background: #f8fafc; color: #94a3b8;
    }
    .typing-dots { display: flex; gap: 4px; }
    .typing-dots span {
      width: 6px; height: 6px; background: #94a3b8; border-radius: 50%;
      animation: typing-bounce 1.2s infinite;
    }
    .typing-dots span:nth-child(2) { animation-delay: .2s; }
    .typing-dots span:nth-child(3) { animation-delay: .4s; }
    @keyframes typing-bounce {
      0%, 80%, 100% { transform: translateY(0); opacity: .4; }
      40%           { transform: translateY(-6px); opacity: 1; }
    }
    .typing-label { font-size: 12px; font-weight: 500; }

    /* ── Trace panel ──────────────────────────────────────────────── */
    .trace-panel {
      margin-top: 12px !important; border-radius: 10px !important;
      background: #f8fafc !important; border: 1.5px solid #e2e8f0 !important;
      box-shadow: none !important;
    }
    .trace-panel-title {
      display: flex !important; align-items: center; gap: 8px;
      font-size: 12px; font-weight: 700; color: #475569;
      mat-icon { font-size: 15px; height: 15px; width: 15px; color: #6366f1; }
    }
    .trace-count {
      background: #6366f1; color: #fff;
      font-size: 10px; font-weight: 700;
      padding: 1px 7px; border-radius: 20px; margin-left: 4px;
    }
    .trace-body { padding: 4px 0 8px; display: flex; flex-direction: column; gap: 8px; }

    .trace-step {
      background: #fff; border: 1.5px solid #e2e8f0;
      border-radius: 10px; padding: 10px 12px;
      transition: border-color .15s;
    }
    .trace-step--final { border-color: rgba(99,102,241,.35) !important; background: rgba(99,102,241,.03) !important; }
    .trace-step--fail  { border-color: rgba(239,68,68,.3) !important; background: rgba(239,68,68,.03) !important; }

    .step-header { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; flex-wrap: wrap; }
    .step-num {
      width: 22px; height: 22px; border-radius: 6px; flex-shrink: 0;
      background: #e2e8f0; color: #64748b;
      display: flex; align-items: center; justify-content: center;
      font-size: 11px; font-weight: 700;
    }
    .step-num--final { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #fff; }
    .step-num--fail  { background: #fef2f2; color: #dc2626; }

    .step-action {
      display: flex; align-items: center; gap: 4px;
      background: #eef2ff; color: #4f46e5;
      padding: 2px 8px; border-radius: 20px;
      font-size: 11px; font-weight: 700; flex-shrink: 0;
      mat-icon { font-size: 12px; height: 12px; width: 12px; }
    }
    .step-status {
      display: flex; align-items: center; gap: 3px;
      margin-left: auto; font-size: 10px; font-weight: 700;
      padding: 2px 7px; border-radius: 20px; flex-shrink: 0;
      mat-icon { font-size: 12px; height: 12px; width: 12px; }
    }
    .step-status--ok   { background: #ecfdf5; color: #059669; }
    .step-status--fail { background: #fef2f2; color: #dc2626; }

    .step-field {
      display: flex; gap: 8px; font-size: 12px; color: #334155;
      margin-top: 4px; align-items: flex-start; line-height: 1.5;
    }
    .field-label {
      display: flex; align-items: center; gap: 3px;
      font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em;
      color: #94a3b8; white-space: nowrap; flex-shrink: 0; padding-top: 2px;
      mat-icon { font-size: 12px; height: 12px; width: 12px; }
    }
    .step-field--thought .field-label { color: #8b5cf6; }
    .step-field--input   .field-label { color: #6366f1; }
    .step-field--obs     .field-label { color: #059669; }
    .field-val { flex: 1; }
    .field-code {
      flex: 1; font-family: 'JetBrains Mono', 'Fira Code', monospace;
      font-size: 11px; background: #f1f5f9; padding: 4px 8px; border-radius: 6px;
      display: block; white-space: pre-wrap; word-break: break-all; color: #1e293b;
    }

    /* ── Error bar ────────────────────────────────────────────────── */
    .chat-error {
      display: flex; align-items: center; gap: 8px;
      background: #fef2f2; color: #dc2626; border-top: 2px solid #fecaca;
      padding: 10px 16px; font-size: 13px; font-weight: 500;
      flex-shrink: 0;
      mat-icon:first-child { flex-shrink: 0; }
    }
    .err-close { margin-left: auto; color: #dc2626; }

    /* ── Input area ───────────────────────────────────────────────── */
    .input-area {
      padding: 14px 16px 16px; border-top: 1px solid #f1f5f9;
      background: linear-gradient(180deg, #fff 0%, #f8fafc 100%); flex-shrink: 0;
    }
    .input-area--disabled { opacity: .6; pointer-events: none; }

    .mode-selector {
      display: flex; gap: 6px; margin-bottom: 10px;
    }
    .mode-btn {
      display: flex; align-items: center; gap: 5px;
      padding: 5px 12px; border-radius: 20px; border: 1.5px solid #e2e8f0;
      background: #f8fafc; cursor: pointer; font-size: 12px; font-weight: 600;
      color: #64748b; transition: all .15s; font-family: inherit;
      mat-icon { font-size: 14px; height: 14px; width: 14px; }
    }
    .mode-btn:hover { border-color: var(--mode-c, #6366f1); color: var(--mode-c, #6366f1); background: color-mix(in srgb, var(--mode-c, #6366f1) 8%, transparent); }
    .mode-btn--active {
      border-color: var(--mode-c, #6366f1) !important;
      color: var(--mode-c, #6366f1) !important;
      background: color-mix(in srgb, var(--mode-c, #6366f1) 12%, transparent) !important;
      box-shadow: 0 2px 8px color-mix(in srgb, var(--mode-c, #6366f1) 25%, transparent);
    }

    .input-row { display: flex; gap: 10px; align-items: flex-end; }
    .textarea-wrap {
      flex: 1; background: #fff; border: 1.5px solid #e2e8f0; border-radius: 14px;
      padding: 10px 14px; transition: border-color .15s, box-shadow .15s;
    }
    .textarea-wrap:focus-within {
      border-color: #6366f1;
      box-shadow: 0 0 0 3px rgba(99,102,241,.15);
    }
    .chat-textarea {
      width: 100%; border: none; outline: none; resize: none;
      font-size: 14px; color: #1e293b; background: transparent;
      font-family: 'Inter', Roboto, sans-serif; line-height: 1.55;
      max-height: 120px; overflow-y: auto;
      &::placeholder { color: #94a3b8; }
      &:disabled { cursor: not-allowed; }
    }

    .send-btn {
      width: 44px; height: 44px; border-radius: 14px; border: none;
      background: #e2e8f0; color: #94a3b8;
      display: flex; align-items: center; justify-content: center; cursor: pointer;
      transition: all .2s; flex-shrink: 0;
      mat-icon { font-size: 20px; height: 20px; width: 20px; }
      &:disabled { cursor: not-allowed; opacity: .5; }
    }
    .send-btn--ready {
      background: var(--grad-primary);
      color: #fff;
      box-shadow: 0 4px 14px rgba(99,102,241,.45);
      &:hover { transform: scale(1.06); box-shadow: 0 6px 20px rgba(99,102,241,.55); }
    }

    .no-ws-hint { margin: 6px 0 0; font-size: 12px; color: #f59e0b; font-weight: 500; text-align: center; }
  `],
})
export class ChatPanelComponent implements AfterViewChecked {
  activeWorkspace = input<Workspace | null>(null);
  private agentApi = inject(AgentApiService);

  messageList = viewChild<ElementRef<HTMLDivElement>>('messageList');

  messages = signal<ChatMessage[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);
  queryText = '';
  selectedMode: AgentMode = 'multi';

  modeEntries = (Object.keys(MODE_META) as AgentMode[]).map((m) => ({ mode: m, ...MODE_META[m] }));

  private shouldScroll = false;

  ngAfterViewChecked(): void {
    if (this.shouldScroll) { this.scrollToBottom(); this.shouldScroll = false; }
  }

  onKeydown(e: KeyboardEvent): void {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.send(); }
  }

  send(): void {
    const ws = this.activeWorkspace();
    const query = this.queryText.trim();
    if (!ws || !query || this.loading()) return;

    this.error.set(null);
    this.messages.update((m) => [...m, {
      id: crypto.randomUUID(), role: 'user', content: query,
      mode: this.selectedMode, timestamp: new Date(),
    }]);
    this.queryText = '';
    this.loading.set(true);
    this.shouldScroll = true;

    const start = Date.now();
    this.agentApi.query(this.selectedMode, { query, workspace_id: ws.id }).subscribe({
      next: (res) => {
        const elapsed = Date.now() - start;
        this.messages.update((m) => [...m, {
          id: crypto.randomUUID(), role: 'assistant',
          content: res.final_answer ?? res.error ?? '(no answer)',
          mode: this.selectedMode, response: res, responseTimeMs: elapsed, timestamp: new Date(),
        }]);
        this.loading.set(false);
        this.shouldScroll = true;
      },
      error: (err) => {
        this.error.set(mapApiError(err).message);
        this.loading.set(false);
        this.shouldScroll = true;
      },
    });
  }

  modeLabel(mode: AgentMode): string { return MODE_META[mode]?.label ?? mode; }
  modeColor(mode: AgentMode): string { return MODE_META[mode]?.color ?? '#6366f1'; }
  modeIcon(mode: AgentMode): string  { return MODE_META[mode]?.icon  ?? 'smart_toy'; }

  formatInput(val: unknown): string {
    if (typeof val === 'string') return val;
    try { return JSON.stringify(val, null, 2); } catch { return String(val); }
  }

  private scrollToBottom(): void {
    const el = this.messageList()?.nativeElement;
    if (el) el.scrollTop = el.scrollHeight;
  }
}
