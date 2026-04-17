import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastController } from '@ionic/angular';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: false,
})
export class LoginPage {
  loginForm: FormGroup;
  loading = false;

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private router: Router,
    private toastCtrl: ToastController
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  async onLogin(): Promise<void> {
    if (this.loginForm.invalid || this.loading) return;

    this.loading = true;
    const { email, password } = this.loginForm.value as { email: string; password: string };

    this.apiService.login({ email, password }).subscribe({
      next: (response) => {
        this.apiService.saveSession(response);
        this.router.navigate(['/feed'], { replaceUrl: true });
      },
      error: async (err) => {
        this.loading = false;
        const message: string = err?.error?.message ?? 'Error al iniciar sesión.';
        const toast = await this.toastCtrl.create({
          message,
          duration: 3000,
          color: 'danger',
          position: 'bottom',
        });
        await toast.present();
      },
      complete: () => {
        this.loading = false;
      },
    });
  }

  goToRegister(): void {
    this.router.navigate(['/register']);
  }
}
