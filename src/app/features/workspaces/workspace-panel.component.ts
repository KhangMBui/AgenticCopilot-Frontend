import {
  Component,
  inject,
  output,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { WorkspaceApiService } from '../../core/api/workspace-api.service';
import { Workspace } from '../../core/models/workspace.model';
import { mapApiError } from '../../core/api/error-mapper';
import { LoadingButtonComponent } from '../../shared/loading-button/loading-button.component';

@Component({
  selector: 'app-workspace-panel',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatDividerModule,
    MatTooltipModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    LoadingButtonComponent,
  ],
  template: `
    <mat-card class="ws-card">
      <mat-card-content>

        <div class="panel-header">
          <div class="panel-icon-wrap">
            <mat-icon>workspaces</mat-icon>
          </div>
          <div>
            <div class="panel-title">Workspaces</div>
            <div class="panel-subtitle">{{ workspaces().length }} workspace{{ workspaces().length !== 1 ? 's' : '' }}</div>
          </div>
          <button mat-icon-button class="refresh-btn" (click)="load()" [matTooltip]="'Refresh'" [disabled]="loading()">
            <mat-icon [class.spinning]="loading()">refresh</mat-icon>
          </button>
        </div>

        @if (error()) {
          <div class="panel-error fade-in-up">
            <mat-icon>error_outline</mat-icon>
            {{ error() }}
          </div>
        }

        <div class="create-form">
          <mat-form-field appearance="outline" class="create-input">
            <mat-label>New workspace name</mat-label>
            <mat-icon matPrefix>add_circle_outline</mat-icon>
            <input matInput [(ngModel)]="newName" (keydown.enter)="create()" placeholder="e.g. project-alpha" />
          </mat-form-field>
          <app-loading-button
            label="Create"
            [loading]="creating()"
            [disabled]="!newName.trim()"
            (clicked)="create()"
          />
        </div>

        <mat-divider class="section-divider" />

        @if (loading() && workspaces().length === 0) {
          <div class="loading-state">
            <mat-spinner diameter="24" strokeWidth="2" />
            <span>Loading workspaces…</span>
          </div>
        } @else if (workspaces().length === 0) {
          <div class="empty-state">
            <mat-icon>folder_open</mat-icon>
            <span>No workspaces yet. Create one above.</span>
          </div>
        } @else {
          <div class="ws-list">
            @for (ws of workspaces(); track ws.id) {
              <div
                class="ws-item"
                [class.ws-item--active]="selectedId() === ws.id"
                (click)="select(ws)"
                [matTooltip]="'ID: ' + ws.id"
              >
                <div class="ws-icon-wrap" [class.ws-icon-wrap--active]="selectedId() === ws.id">
                  <mat-icon>{{ selectedId() === ws.id ? 'folder_open' : 'folder' }}</mat-icon>
                </div>
                <div class="ws-info">
                  <div class="ws-name">{{ ws.name }}</div>
                  <div class="ws-id">ID #{{ ws.id }}</div>
                </div>
                @if (selectedId() === ws.id) {
                  <div class="ws-active-badge">
                    <mat-icon>check_circle</mat-icon>
                    Active
                  </div>
                }
              </div>
            }
          </div>
        }

      </mat-card-content>
    </mat-card>
  `,
  styles: [`
    .ws-card { background: #fff; }

    .panel-header {
      display: flex; align-items: center; gap: 12px; margin-bottom: 16px;
    }
    .panel-icon-wrap {
      width: 40px; height: 40px; border-radius: 12px;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 12px rgba(99,102,241,.35); flex-shrink: 0;
    }
    .panel-icon-wrap mat-icon { color: #fff; font-size: 20px; height: 20px; width: 20px; }
    .panel-title { font-size: 15px; font-weight: 700; color: #1e293b; line-height: 1.2; }
    .panel-subtitle { font-size: 11px; color: #94a3b8; font-weight: 500; }
    .refresh-btn { margin-left: auto; color: #94a3b8; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .spinning { animation: spin .8s linear infinite; }

    .panel-error {
      display: flex; align-items: center; gap: 8px;
      background: #fef2f2; color: #dc2626; border: 1px solid #fecaca;
      padding: 10px 14px; border-radius: 10px;
      font-size: 12px; font-weight: 500; margin-bottom: 12px;
    }
    .panel-error mat-icon { font-size: 16px; height: 16px; width: 16px; }

    .create-form { display: flex; gap: 10px; align-items: flex-start; }
    .create-input { flex: 1; }
    .section-divider { margin: 14px 0; }

    .loading-state, .empty-state {
      display: flex; align-items: center; justify-content: center; gap: 10px;
      padding: 20px; color: #94a3b8; font-size: 13px; font-weight: 500;
    }
    .empty-state mat-icon { font-size: 26px; height: 26px; width: 26px; opacity: .5; }

    .ws-list { display: flex; flex-direction: column; gap: 6px; }

    .ws-item {
      display: flex; align-items: center; gap: 12px;
      padding: 10px 12px; border-radius: 12px;
      border: 1.5px solid transparent; cursor: pointer;
      transition: all .18s cubic-bezier(.4,0,.2,1); background: #f8fafc;
    }
    .ws-item:hover {
      background: linear-gradient(135deg, rgba(99,102,241,.06), rgba(139,92,246,.06));
      border-color: rgba(99,102,241,.2);
    }
    .ws-item--active {
      background: linear-gradient(135deg, rgba(99,102,241,.1), rgba(139,92,246,.08)) !important;
      border-color: rgba(99,102,241,.4) !important;
      box-shadow: 0 2px 12px rgba(99,102,241,.15);
    }

    .ws-icon-wrap {
      width: 34px; height: 34px; border-radius: 9px; background: #e2e8f0;
      display: flex; align-items: center; justify-content: center;
      transition: background .18s; flex-shrink: 0;
    }
    .ws-icon-wrap mat-icon { font-size: 18px; height: 18px; width: 18px; color: #64748b; }
    .ws-icon-wrap--active { background: linear-gradient(135deg, #6366f1, #8b5cf6); }
    .ws-icon-wrap--active mat-icon { color: #fff; }

    .ws-info { flex: 1; min-width: 0; }
    .ws-name { font-size: 13px; font-weight: 600; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ws-id { font-size: 11px; color: #94a3b8; font-weight: 500; }

    .ws-active-badge {
      display: flex; align-items: center; gap: 3px;
      font-size: 11px; font-weight: 600; color: #6366f1;
      background: rgba(99,102,241,.1); padding: 3px 8px; border-radius: 20px; white-space: nowrap;
    }
    .ws-active-badge mat-icon { font-size: 13px; height: 13px; width: 13px; }
  `],
})
export class WorkspacePanelComponent implements OnInit {
  workspaceSelected = output<Workspace | null>();
  private api = inject(WorkspaceApiService);

  workspaces = signal<Workspace[]>([]);
  selectedId = signal<number | null>(null);
  loading = signal(false);
  creating = signal(false);
  error = signal<string | null>(null);
  newName = '';

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listWorkspaces().subscribe({
      next: (list) => { this.workspaces.set(list); this.loading.set(false); },
      error: (err)  => { this.error.set(mapApiError(err).message); this.loading.set(false); },
    });
  }

  select(ws: Workspace): void {
    this.selectedId.set(ws.id);
    this.workspaceSelected.emit(ws);
  }

  create(): void {
    const name = this.newName.trim();
    if (!name || this.creating()) return;
    this.creating.set(true);
    this.error.set(null);
    this.api.createWorkspace({ name }).subscribe({
      next: (ws) => { this.workspaces.update((l) => [...l, ws]); this.newName = ''; this.creating.set(false); this.select(ws); },
      error: (err) => { this.error.set(mapApiError(err).message); this.creating.set(false); },
    });
  }
}
