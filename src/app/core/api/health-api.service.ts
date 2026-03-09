import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { HealthResponse } from '../models/health.model';

@Injectable({ providedIn: 'root' })
export class HealthApiService {
  private http = inject(HttpClient);
  private base = environment.apiBaseUrl;

  check(): Observable<HealthResponse> {
    return this.http.get<HealthResponse>(`${this.base}/health`);
  }
}
