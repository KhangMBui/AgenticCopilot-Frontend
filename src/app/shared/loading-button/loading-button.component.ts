import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-loading-button',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatProgressSpinnerModule, MatIconModule],
  template: `
    <button
      mat-raised-button
      color="primary"
      [disabled]="loading() || disabled()"
      (click)="clicked.emit()"
      type="button"
      class="load-btn"
    >
      @if (loading()) {
        <mat-spinner
          diameter="16"
          strokeWidth="2"
          class="btn-spinner"
        />
      }
      <span>{{ label() }}</span>
    </button>
  `,
  styles: [`
    .load-btn {
      display: inline-flex !important;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
    }
    .btn-spinner {
      display: inline-flex;
      --mdc-circular-progress-active-indicator-color: rgba(255,255,255,.85);
    }
  `],
})
export class LoadingButtonComponent {
  label    = input.required<string>();
  loading  = input<boolean>(false);
  disabled = input<boolean>(false);
  clicked  = output<void>();
}
