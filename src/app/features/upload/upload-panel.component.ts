import {
  Component,
  inject,
  input,
  signal,
  ElementRef,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';

import { WorkspaceApiService } from '../../core/api/workspace-api.service';
import { Workspace } from '../../core/models/workspace.model';
import { UploadedFile } from '../../core/models/upload.model';
import { mapApiError } from '../../core/api/error-mapper';
import { LoadingButtonComponent } from '../../shared/loading-button/loading-button.component';

const ACCEPTED_TYPES = [
  'text/plain','application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword','text/x-python','text/javascript','application/json',
  'text/html','text/css','text/markdown','text/x-typescript',
  'text/x-java-source','text/x-c','text/x-csrc','text/x-c++src',
];

const EXT_ICON: Record<string, string> = {
  pdf: 'picture_as_pdf', txt: 'text_snippet', docx: 'article', doc: 'article',
  py: 'code', js: 'code', ts: 'code', json: 'data_object',
  html: 'html', css: 'css', md: 'article', java: 'code', c: 'code', cpp: 'code',
};
const EXT_COLOR: Record<string, string> = {
  pdf: '#ef4444', txt: '#64748b', docx: '#3b82f6', doc: '#3b82f6',
  py: '#f59e0b', js: '#eab308', ts: '#6366f1', json: '#10b981',
  html: '#f97316', css: '#8b5cf6', md: '#6b7280', java: '#f97316',
};

@Component({
  selector: 'app-upload-panel',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatIconModule,
    MatDividerModule,
    MatSnackBarModule,
    MatTooltipModule,
    LoadingButtonComponent,
  ],
  template: `
    <mat-card class="upload-card">
      <mat-card-content>

        <div class="panel-header">
          <div class="panel-icon-wrap">
            <mat-icon>upload_file</mat-icon>
          </div>
          <div>
            <div class="panel-title">Upload Document</div>
            <div class="panel-subtitle">
              @if (activeWorkspace()) { Into "{{ activeWorkspace()!.name }}" }
              @else { Select a workspace first }
            </div>
          </div>
        </div>

        @if (!activeWorkspace()) {
          <div class="no-ws-notice">
            <mat-icon>lock</mat-icon>
            <span>Select a workspace to enable uploads</span>
          </div>
        } @else {

          <div
            class="drop-zone"
            [class.drop-zone--drag]="isDragging()"
            [class.drop-zone--has-file]="!!selectedFile()"
            (dragover)="onDragOver($event)"
            (dragleave)="isDragging.set(false)"
            (drop)="onDrop($event)"
            (click)="fileInput.nativeElement.click()"
          >
            @if (!selectedFile()) {
              <div class="drop-icon-wrap">
                <mat-icon>cloud_upload</mat-icon>
              </div>
              <p class="drop-primary">Drop a file here</p>
              <p class="drop-secondary">or click to browse</p>
              <div class="drop-types">pdf &bull; docx &bull; txt &bull; py &bull; js &bull; ts &bull; json &bull; md</div>
            } @else {
              <div class="selected-preview">
                <div class="file-icon-wrap" [style.background]="fileColor()">
                  <mat-icon>{{ fileIcon() }}</mat-icon>
                </div>
                <div class="file-details">
                  <div class="file-name">{{ selectedFile()!.name }}</div>
                  <div class="file-meta">{{ formatSize(selectedFile()!.size) }} &bull; ready to upload</div>
                </div>
                <button mat-icon-button class="clear-btn" (click)="clearFile($event)" matTooltip="Remove">
                  <mat-icon>close</mat-icon>
                </button>
              </div>
            }
          </div>

          <input
            #fileInput
            type="file"
            style="display:none"
            [accept]="acceptedMimes"
            (change)="onFileSelected($event)"
          />

          @if (selectedFile()) {
            <app-loading-button
              label="Upload to workspace"
              [loading]="uploading()"
              (clicked)="upload()"
              style="display:block;margin-top:10px"
            />
          }

          @if (error()) {
            <div class="panel-error fade-in-up">
              <mat-icon>error_outline</mat-icon>
              {{ error() }}
            </div>
          }

          @if (uploadedFiles().length > 0) {
            <mat-divider style="margin:14px 0" />
            <div class="log-header">
              <mat-icon>history</mat-icon>
              Session uploads
            </div>
            <div class="file-log">
              @for (f of uploadedFiles(); track f.name + f.uploadedAt) {
                <div class="log-item fade-in-up">
                  <div class="log-status-dot" [class.log-status-dot--ok]="f.success" [class.log-status-dot--err]="!f.success"></div>
                  <div class="log-info">
                    <div class="log-name">{{ f.name }}</div>
                    <div class="log-meta">{{ formatSize(f.size) }} &bull; {{ f.uploadedAt | date:'HH:mm:ss' }}</div>
                  </div>
                  <mat-icon class="log-icon" [style.color]="f.success ? '#10b981' : '#ef4444'">
                    {{ f.success ? 'check_circle' : 'error' }}
                  </mat-icon>
                </div>
              }
            </div>
          }

        }
      </mat-card-content>
    </mat-card>
  `,
  styles: [`
    .upload-card { background: #fff; }

    .panel-header { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
    .panel-icon-wrap {
      width: 40px; height: 40px; border-radius: 12px;
      background: linear-gradient(135deg, #8b5cf6, #ec4899);
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 12px rgba(139,92,246,.35); flex-shrink: 0;
    }
    .panel-icon-wrap mat-icon { color: #fff; font-size: 20px; height: 20px; width: 20px; }
    .panel-title { font-size: 15px; font-weight: 700; color: #1e293b; line-height: 1.2; }
    .panel-subtitle { font-size: 11px; color: #94a3b8; font-weight: 500; max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    .no-ws-notice {
      display: flex; align-items: center; gap: 10px;
      padding: 16px; border-radius: 12px; background: #f8fafc;
      border: 1.5px dashed #e2e8f0; color: #94a3b8;
      font-size: 13px; font-weight: 500;
    }
    .no-ws-notice mat-icon { color: #cbd5e1; font-size: 20px; height: 20px; width: 20px; }

    .drop-zone {
      border: 2px dashed #e2e8f0; border-radius: 14px;
      padding: 24px 16px; text-align: center; cursor: pointer;
      transition: all .2s cubic-bezier(.4,0,.2,1);
      background: #f8fafc;
    }
    .drop-zone:hover, .drop-zone--drag {
      border-color: #6366f1;
      background: linear-gradient(135deg, rgba(99,102,241,.04), rgba(139,92,246,.04));
      box-shadow: 0 0 0 4px rgba(99,102,241,.08);
    }
    .drop-zone--drag .drop-icon-wrap mat-icon {
      animation: bounce-upload .6s ease infinite;
    }
    .drop-zone--has-file {
      border-style: solid; border-color: rgba(99,102,241,.3);
      background: linear-gradient(135deg, rgba(99,102,241,.04), rgba(139,92,246,.04));
      cursor: default;
    }
    .drop-icon-wrap {
      width: 52px; height: 52px; border-radius: 16px; margin: 0 auto 10px;
      background: linear-gradient(135deg, rgba(99,102,241,.12), rgba(139,92,246,.12));
      display: flex; align-items: center; justify-content: center;
    }
    .drop-icon-wrap mat-icon { font-size: 28px; height: 28px; width: 28px; color: #6366f1; }
    .drop-primary { margin: 0 0 4px; font-size: 14px; font-weight: 600; color: #1e293b; }
    .drop-secondary { margin: 0 0 8px; font-size: 12px; color: #94a3b8; }
    .drop-types { font-size: 11px; color: #cbd5e1; font-weight: 500; letter-spacing: .03em; }

    /* Selected file preview */
    .selected-preview {
      display: flex; align-items: center; gap: 12px; cursor: default;
    }
    .file-icon-wrap {
      width: 44px; height: 44px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      opacity: .85;
    }
    .file-icon-wrap mat-icon { color: #fff; font-size: 22px; height: 22px; width: 22px; }
    .file-details { flex: 1; min-width: 0; text-align: left; }
    .file-name { font-size: 13px; font-weight: 600; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .file-meta { font-size: 11px; color: #94a3b8; }
    .clear-btn { color: #94a3b8; flex-shrink: 0; }

    .panel-error {
      display: flex; align-items: center; gap: 8px;
      background: #fef2f2; color: #dc2626; border: 1px solid #fecaca;
      padding: 10px 14px; border-radius: 10px;
      font-size: 12px; font-weight: 500; margin-top: 10px;
    }
    .panel-error mat-icon { font-size: 16px; height: 16px; width: 16px; }

    /* Log */
    .log-header {
      display: flex; align-items: center; gap: 6px;
      font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: .06em;
      margin-bottom: 8px;
    }
    .log-header mat-icon { font-size: 14px; height: 14px; width: 14px; }
    .file-log { display: flex; flex-direction: column; gap: 5px; }
    .log-item {
      display: flex; align-items: center; gap: 10px;
      padding: 8px 10px; border-radius: 10px; background: #f8fafc;
      border: 1px solid #f1f5f9;
    }
    .log-status-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
    .log-status-dot--ok  { background: #10b981; }
    .log-status-dot--err { background: #ef4444; }
    .log-info { flex: 1; min-width: 0; }
    .log-name { font-size: 12px; font-weight: 600; color: #334155; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .log-meta { font-size: 11px; color: #94a3b8; }
    .log-icon { font-size: 16px; height: 16px; width: 16px; flex-shrink: 0; }
  `],
})
export class UploadPanelComponent {
  activeWorkspace = input<Workspace | null>(null);

  private api = inject(WorkspaceApiService);
  private snackBar = inject(MatSnackBar);

  fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  selectedFile = signal<File | null>(null);
  uploading = signal(false);
  isDragging = signal(false);
  error = signal<string | null>(null);
  uploadedFiles = signal<UploadedFile[]>([]);

  acceptedMimes = ACCEPTED_TYPES.join(',');

  fileExt(): string { return this.selectedFile()?.name.split('.').pop()?.toLowerCase() ?? ''; }
  fileIcon(): string { return EXT_ICON[this.fileExt()] ?? 'insert_drive_file'; }
  fileColor(): string { return EXT_COLOR[this.fileExt()] ?? '#6366f1'; }

  onDragOver(e: DragEvent): void { e.preventDefault(); this.isDragging.set(true); }
  onDrop(e: DragEvent): void {
    e.preventDefault(); this.isDragging.set(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) this.setFile(file);
  }
  onFileSelected(e: Event): void {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (f) this.setFile(f);
    (e.target as HTMLInputElement).value = '';
  }
  clearFile(e: MouseEvent): void { e.stopPropagation(); this.selectedFile.set(null); this.error.set(null); }
  private setFile(file: File): void { this.error.set(null); this.selectedFile.set(file); }

  upload(): void {
    const ws = this.activeWorkspace();
    const file = this.selectedFile();
    if (!ws || !file || this.uploading()) return;
    this.uploading.set(true);
    this.error.set(null);

    this.api.uploadDocument(ws.id, file).subscribe({
      next: () => {
        this.uploading.set(false);
        this.uploadedFiles.update((l) => [{ name: file.name, size: file.size, uploadedAt: new Date(), success: true }, ...l]);
        this.selectedFile.set(null);
        this.snackBar.open(`"${file.name}" uploaded!`, 'Dismiss', { duration: 3000, panelClass: 'snack-success' });
      },
      error: (err) => {
        const msg = mapApiError(err).message;
        this.uploading.set(false);
        this.uploadedFiles.update((l) => [{ name: file.name, size: file.size, uploadedAt: new Date(), success: false }, ...l]);
        this.error.set(msg);
        this.snackBar.open(`Upload failed: ${msg}`, 'Dismiss', { duration: 5000, panelClass: 'snack-error' });
      },
    });
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}
