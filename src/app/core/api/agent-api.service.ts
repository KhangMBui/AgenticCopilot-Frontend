import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AgentRequest, AgentResponse, AgentMode } from '../models/agent.model';

@Injectable({ providedIn: 'root' })
export class AgentApiService {
  private http = inject(HttpClient);
  private base = environment.apiBaseUrl;

  private endpointFor(mode: AgentMode): string {
    switch (mode) {
      case 'agent':      return `${this.base}/agent`;
      case 'langgraph':  return `${this.base}/agent/langgraph`;
      case 'multi':      return `${this.base}/agent/multi`;
    }
  }

  query(mode: AgentMode, req: AgentRequest): Observable<AgentResponse> {
    return this.http.post<AgentResponse>(this.endpointFor(mode), req);
  }
}
