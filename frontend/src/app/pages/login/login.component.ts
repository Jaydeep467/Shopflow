import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/shop.services';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-container">
      <div class="auth-card">
        <h1>🛒 ShopFlow</h1>
        <h2>Sign In</h2>
        <p class="error" *ngIf="error" data-cy="error-message">{{error}}</p>
        <form [formGroup]="form" (ngSubmit)="onSubmit()">
          <div class="field">
            <label>Email</label>
            <input type="email" formControlName="email" data-cy="email-input" placeholder="you@example.com" />
            <span class="field-error" data-cy="email-error" *ngIf="form.get('email')?.touched && form.get('email')?.invalid">Valid email required</span>
          </div>
          <div class="field">
            <label>Password</label>
            <input type="password" formControlName="password" data-cy="password-input" placeholder="••••••••" />
          </div>
          <button type="submit" class="btn-submit" data-cy="login-btn" [disabled]="loading">
            {{loading ? 'Signing in...' : 'Sign In'}}
          </button>
        </form>
        <p class="switch-link">Don't have an account? <a routerLink="/register">Register</a></p>
      </div>
    </div>
  `,
  styles: [`
    .auth-container { display:flex; justify-content:center; align-items:center; min-height:80vh; }
    .auth-card { background:#0f172a; border:1px solid #1e293b; border-radius:16px; padding:40px; width:100%; max-width:400px; }
    h1 { color:#38bdf8; font-size:24px; margin:0 0 4px; }
    h2 { color:#e2e8f0; font-size:18px; margin:0 0 24px; font-weight:500; }
    .error { color:#f87171; font-size:13px; margin-bottom:16px; }
    .field { margin-bottom:16px; }
    .field label { display:block; color:#94a3b8; font-size:12px; text-transform:uppercase; letter-spacing:1px; margin-bottom:6px; }
    .field input { width:100%; padding:10px 12px; background:#020817; border:1px solid #1e293b; border-radius:8px; color:#e2e8f0; font-size:14px; box-sizing:border-box; outline:none; }
    .field-error { color:#f87171; font-size:11px; margin-top:4px; display:block; }
    .btn-submit { width:100%; padding:12px; background:#38bdf8; color:#020817; border:none; border-radius:8px; font-weight:700; font-size:14px; cursor:pointer; margin-top:8px; }
    .btn-submit:disabled { opacity:0.6; cursor:not-allowed; }
    .switch-link { text-align:center; color:#64748b; font-size:13px; margin-top:16px; }
    .switch-link a { color:#38bdf8; text-decoration:none; }
  `]
})
export class LoginComponent {
  form    = this.fb.group({ email: ['', [Validators.required, Validators.email]], password: ['', Validators.required] });
  error   = '';
  loading = false;

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {}

  onSubmit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true; this.error = '';
    const { email, password } = this.form.value;
    this.auth.login(email!, password!).subscribe({
      next: () => this.router.navigate(['/']),
      error: (err) => { this.error = err.error?.error || 'Login failed'; this.loading = false; }
    });
  }
}