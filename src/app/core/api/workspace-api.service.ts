import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Workspace, CreateWorkspaceRequest } from '../models/workspace.model';
import { UploadResponse } from '../models/upload.model';

@Injectable({ providedIn: 'root' })
export class WorkspaceApiService {
  private http = inject(HttpClient);
  private base = environment.apiBaseUrl;

  listWorkspaces(): Observable<Workspace[]> {
    return this.http.get<Workspace[]>(`${this.base}/workspaces`);
  }

  createWorkspace(req: CreateWorkspaceRequest): Observable<Workspace> {
    return this.http.post<Workspace>(`${this.base}/workspaces`, req);
  }

  getWorkspace(id: number): Observable<Workspace> {
    return this.http.get<Workspace>(`${this.base}/workspaces/${id}`);
  }

  uploadDocument(workspaceId: number, file: File): Observable<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    return this.http.post<UploadResponse>(
      `${this.base}/workspaces/${workspaceId}/documents/upload`,
      formData
    );
  }
}
