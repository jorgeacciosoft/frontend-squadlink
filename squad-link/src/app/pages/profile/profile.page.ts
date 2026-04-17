import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NavController, LoadingController, ToastController } from '@ionic/angular';
import { ApiService, UserProfile } from '../../services/api.service';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: false,
})
export class ProfilePage implements OnInit {
  form!: FormGroup;
  user: UserProfile | null = null;
  fotoPreview: string | null = null;
  private selectedFile: File | null = null;

  nivelOpciones: Array<'Scaled' | 'Intermediate' | 'RX'> = ['Scaled', 'Intermediate', 'RX'];
  nivelSeleccionado: 'Scaled' | 'Intermediate' | 'RX' = 'Intermediate';

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    private nav: NavController,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(2)]],
    });
    this.loadProfile();
  }

  private async loadProfile(): Promise<void> {
    const loading = await this.loadingCtrl.create({ message: 'Cargando perfil...' });
    await loading.present();
    this.api.getMe().subscribe({
      next: (u) => {
        this.user = u;
        this.nivelSeleccionado = u.nivel;
        this.form.patchValue({ nombre: u.nombre });
        this.fotoPreview = u.foto_url ?? null;
        loading.dismiss();
      },
      error: () => {
        loading.dismiss();
        this.showToast('No se pudo cargar el perfil.', 'danger');
      },
    });
  }

  selectNivel(n: 'Scaled' | 'Intermediate' | 'RX'): void {
    this.nivelSeleccionado = n;
  }

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.selectedFile = file;
    const reader = new FileReader();
    reader.onload = () => (this.fotoPreview = reader.result as string);
    reader.readAsDataURL(file);
  }

  async save(): Promise<void> {
    if (this.form.invalid) return;

    const loading = await this.loadingCtrl.create({ message: 'Guardando...' });
    await loading.present();

    try {
      // 1. Si hay foto nueva, subirla primero
      if (this.selectedFile) {
        await new Promise<void>((resolve, reject) => {
          this.api.uploadAvatar(this.selectedFile!).subscribe({
            next: (r) => {
              if (this.user) this.user.foto_url = r.foto_url;
              localStorage.setItem('sl_user', JSON.stringify({ ...this.user, foto_url: r.foto_url }));
              this.fotoPreview = r.foto_url;
              resolve();
            },
            error: reject,
          });
        });
      }

      // 2. Actualizar nombre y nivel
      await new Promise<void>((resolve, reject) => {
        this.api.updateMe({ nombre: this.form.value.nombre, nivel: this.nivelSeleccionado }).subscribe({
          next: (u) => {
            this.user = u;
            localStorage.setItem('sl_user', JSON.stringify(u));
            resolve();
          },
          error: reject,
        });
      });

      await loading.dismiss();
      this.showToast('Perfil actualizado.', 'success');
    } catch {
      await loading.dismiss();
      this.showToast('Error al guardar el perfil.', 'danger');
    }
  }

  logout(): void {
    this.api.clearSession();
    this.nav.navigateRoot('/login');
  }

  private async showToast(message: string, color: string): Promise<void> {
    const t = await this.toastCtrl.create({ message, duration: 3000, color, position: 'top' });
    await t.present();
  }
}
