import {
  Component,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

import { HealthApiService } from './core/api/health-api.service';
import { Workspace } from './core/models/workspace.model';
import { WorkspacePanelComponent } from './features/workspaces/workspace-panel.component';
import { UploadPanelComponent } from './features/upload/upload-panel.component';
import { ChatPanelComponent } from './features/chat/chat-panel.component';

type HealthStatus = 'checking' | 'ok' | 'error';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    MatToolbarModule,
    MatIconModule,
    MatTooltipModule,
    WorkspacePanelComponent,
    UploadPanelComponent,
    ChatPanelComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  private healthApi = inject(HealthApiService);

  activeWorkspace = signal<Workspace | null>(null);
  healthStatus = signal<HealthStatus>('checking');

  ngOnInit(): void {
    this.checkHealth();
    setInterval(() => this.checkHealth(), 30_000);
  }

  checkHealth(): void {
    this.healthStatus.set('checking');
    this.healthApi.check().subscribe({
      next: () => this.healthStatus.set('ok'),
      error: () => this.healthStatus.set('error'),
    });
  }

  onWorkspaceSelected(ws: Workspace | null): void {
    this.activeWorkspace.set(ws);
  }

  get healthLabel(): string {
    const map: Record<HealthStatus, string> = { checking: 'Checking API…', ok: 'API online', error: 'API unreachable' };
    return map[this.healthStatus() as HealthStatus];
  }
}
