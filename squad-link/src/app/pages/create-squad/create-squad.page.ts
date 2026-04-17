import { Component, ViewChild, ElementRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastController, LoadingController } from '@ionic/angular';
import { ApiService } from '../../services/api.service';
import { GeoService } from '../../services/geo.service';

@Component({
  selector: 'app-create-squad',
  templateUrl: './create-squad.page.html',
  styleUrls: ['./create-squad.page.scss'],
  standalone: false,
})
export class CreateSquadPage {
  @ViewChild('imageInput') private imageInput!: ElementRef<HTMLInputElement>;

  squadForm: FormGroup;
  squadImagePreview: string | null = null;
  private squadImageFile: File | null = null;

  readonly niveles: Array<'Scaled' | 'Intermediate' | 'RX'> = ['Scaled', 'Intermediate', 'RX'];

  readonly nivelColorMap: Record<string, string> = {
    Scaled: 'success',
    Intermediate: 'warning',
    RX: 'danger',
  };

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private geoService: GeoService,
    private router: Router,
    private toastCtrl: ToastController,
    private loadingCtrl: LoadingController
  ) {
    this.squadForm = this.fb.group({
      titulo: ['', [Validators.required, Validators.minLength(3)]],
      descripcion: [''],
      nivel_requerido: ['Intermediate', Validators.required],
      max_miembros: [10, [Validators.required, Validators.min(2), Validators.max(100)]],
    });
  }

  pickImage(): void {
    this.imageInput.nativeElement.click();
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input?.files?.[0];
    if (!file) return;
    this.squadImageFile = file;
    const reader = new FileReader();
    reader.onload = (e) => { this.squadImagePreview = e.target?.result as string; };
    reader.readAsDataURL(file);
  }

  async onSubmit(): Promise<void> {
    if (this.squadForm.invalid) return;

    const loading = await this.loadingCtrl.create({
      message: 'Creando squad...',
      spinner: 'crescent',
    });
    await loading.present();

    const { titulo, descripcion, nivel_requerido, max_miembros } =
      this.squadForm.value as {
        titulo: string;
        descripcion: string;
        nivel_requerido: 'Scaled' | 'Intermediate' | 'RX';
        max_miembros: number;
      };

    let lat: number | undefined;
    let lng: number | undefined;

    try {
      const coords = await this.geoService.getCurrentPosition();
      lat = coords.lat;
      lng = coords.lng;
    } catch {
      // Ubicación opcional
    }

    const createSquad = (foto_url?: string) => {
      this.apiService.createSquad({ titulo, descripcion, nivel_requerido, max_miembros, lat, lng, foto_url }).subscribe({
        next: async () => {
          await loading.dismiss();
          const toast = await this.toastCtrl.create({
            message: '¡Squad creado con éxito!',
            duration: 2500,
            color: 'success',
            position: 'bottom',
          });
          await toast.present();
          this.router.navigate(['/feed'], { replaceUrl: true });
        },
        error: async (err) => {
          await loading.dismiss();
          const message: string = err?.error?.message ?? 'Error al crear el squad.';
          const toast = await this.toastCtrl.create({ message, duration: 3500, color: 'danger', position: 'bottom' });
          await toast.present();
        },
      });
    };

    if (this.squadImageFile) {
      this.apiService.uploadSquadImage(this.squadImageFile).subscribe({
        next: (res) => createSquad(res.foto_url),
        error: async () => {
          await loading.dismiss();
          const toast = await this.toastCtrl.create({ message: 'Error al subir la imagen.', duration: 3000, color: 'danger', position: 'bottom' });
          await toast.present();
        },
      });
    } else {
      createSquad();
    }
  }

  goBack(): void {
    this.router.navigate(['/feed']);
  }

  isInvalid(field: string): boolean {
    const control = this.squadForm.get(field);
    return !!(control?.invalid && control?.touched);
  }
}
