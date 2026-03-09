export interface Workspace {
  id: number;
  name: string;
  created_at?: string;
}

export interface CreateWorkspaceRequest {
  name: string;
}

export interface WorkspaceDocument {
  id: number;
  filename: string;
  uploaded_at?: string;
}
