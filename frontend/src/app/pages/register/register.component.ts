import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/shop.services';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-container">
      <div class="auth-card">
        <h1>🛒 ShopFlow</h1>
        <h2>Create Account</h2>
        <p class="error" *ngIf="error">{{error}}</p>
        <form [formGroup]="form" (ngSubmit)="onSubmit()">
          <div class="field">
            <label>Full Name</label>
            <input type="text" formControlName="fullName" placeholder="Jaydeep Patil" />
            <span class="field-error" *ngIf="form.get('fullName')?.touched && form.get('fullName')?.invalid">Name is required</span>
          </div>
          <div class="field">
            <label>Email</label>
            <input type="email" formControlName="email" placeholder="you@example.com" />
            <span class="field-error" *ngIf="form.get('email')?.touched && form.get('email')?.invalid">Valid email required</span>
          </div>
          <div class="field">
            <label>Password</label>
            <input type="password" formControlName="password" placeholder="Min 8 characters" />
            <span class="field-error" *ngIf="form.get('password')?.touched && form.get('password')?.invalid">Min 8 characters</span>
          </div>
          <button type="submit" class="btn-submit" [disabled]="loading">
            {{loading ? 'Creating account...' : 'Create Account'}}
          </button>
        </form>
        <p class="switch-link">Already have an account? <a routerLink="/login">Sign In</a></p>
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
export class RegisterComponent {
  form = this.fb.group({
    fullName: ['', Validators.required],
    email:    ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });
  error = ''; loading = false;

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {}

  onSubmit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true; this.error = '';
    const { email, password, fullName } = this.form.value;
    this.auth.register(email!, password!, fullName!).subscribe({
      next: () => this.router.navigate(['/']),
      error: (err) => { this.error = err.error?.error || 'Registration failed'; this.loading = false; }
    });
  }
}