import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastController, LoadingController } from '@ionic/angular';
import { ApiService } from '../../services/api.service';
import { GeoService } from '../../services/geo.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  standalone: false,
})
export class RegisterPage {
  registerForm: FormGroup;

  readonly niveles: Array<'Scaled' | 'Intermediate' | 'RX'> = ['Scaled', 'Intermediate', 'RX'];

  readonly nivelDescMap: Record<string, string> = {
    Scaled: 'Principiante / Adaptado',
    Intermediate: 'Nivel medio',
    RX: 'Competitivo / Elite',
  };

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private geoService: GeoService,
    private router: Router,
    private toastCtrl: ToastController,
    private loadingCtrl: LoadingController
  ) {
    this.registerForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
      nivel: ['Intermediate', Validators.required],
    }, { validators: this.passwordMatchValidator });
  }

  private passwordMatchValidator(form: FormGroup): { mismatch: true } | null {
    return form.get('password')?.value === form.get('confirmPassword')?.value
      ? null
      : { mismatch: true };
  }

  async onRegister(): Promise<void> {
    if (this.registerForm.invalid) return;

    const loading = await this.loadingCtrl.create({
      message: 'Creando tu cuenta...',
      spinner: 'crescent',
      cssClass: 'dark-loading',
    });
    await loading.present();

    const { nombre, email, password, nivel } = this.registerForm.value as {
      nombre: string;
      email: string;
      password: string;
      nivel: 'Scaled' | 'Intermediate' | 'RX';
    };

    let lat: number | undefined;
    let lng: number | undefined;

    try {
      const coords = await this.geoService.getCurrentPosition();
      lat = coords.lat;
      lng = coords.lng;
    } catch {
      // La ubicación es opcional en el registro
    }

    this.apiService.register({ nombre, email, password, nivel, lat, lng }).subscribe({
      next: async (response) => {
        await loading.dismiss();
        this.apiService.saveSession(response);
        this.router.navigate(['/feed'], { replaceUrl: true });
      },
      error: async (err) => {
        await loading.dismiss();
        const message: string = err?.error?.message ?? 'Error al crear la cuenta.';
        const toast = await this.toastCtrl.create({
          message,
          duration: 3500,
          color: 'danger',
          position: 'bottom',
        });
        await toast.present();
      },
    });
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }

  isInvalid(field: string): boolean {
    const control = this.registerForm.get(field);
    return !!(control?.invalid && control?.touched);
  }
}

