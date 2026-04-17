import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NavController, LoadingController, ToastController, AlertController, ModalController } from '@ionic/angular';
import { ApiService, SquadDetail, UserProfile, SquadMember } from '../../services/api.service';
import { MemberPhotoModalComponent } from './member-photo-modal.component';

@Component({
  selector: 'app-squad-detail',
  templateUrl: './squad-detail.page.html',
  styleUrls: ['./squad-detail.page.scss'],
  standalone: false,
})
export class SquadDetailPage implements OnInit {
  squad: SquadDetail | null = null;
  loading = true;
  currentUser: UserProfile | null = null;
  selectedMember: SquadMember | null = null;
  viewingFullPhoto: string | null = null;

  get esMiembro(): boolean {
    if (!this.squad || !this.currentUser) return false;
    return this.squad.miembros.some((m) => m.id === this.currentUser!.id);
  }

  get estaLleno(): boolean {
    return !!this.squad && this.squad.miembros.length >= this.squad.max_miembros;
  }

  get nivelSuficiente(): boolean {
    if (!this.squad || !this.currentUser) return false;
    const orden: Record<string, number> = { Scaled: 1, Intermediate: 2, RX: 3 };
    return (orden[this.currentUser.nivel] ?? 0) >= (orden[this.squad.nivel_requerido] ?? 0);
  }

  constructor(
    private route: ActivatedRoute,
    private api: ApiService,
    private nav: NavController,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController,
    private modalCtrl: ModalController
  ) {}

  ngOnInit(): void {
    this.currentUser = this.api.getStoredUser();
    this.loadSquad();
  }

  private loadSquad(): void {
    const id = parseInt(this.route.snapshot.paramMap.get('id') ?? '0');
    this.loading = true;
    this.api.getSquad(id).subscribe({
      next: (s) => {
        this.squad = s;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.showToast('No se pudo cargar el squad.', 'danger');
      },
    });
  }

  async joinSquad(): Promise<void> {
    if (!this.squad) return;
    const loading = await this.loadingCtrl.create({ message: 'Uniéndote...' });
    await loading.present();
    this.api.joinSquad(this.squad.id).subscribe({
      next: async () => {
        await loading.dismiss();
        this.showToast('¡Te has unido al squad!', 'success');
        this.loadSquad(); // Recargar para ver los miembros actualizados
      },
      error: async (err) => {
        await loading.dismiss();
        const msg = err.error?.message ?? 'No se pudo unir al squad.';
        this.showToast(msg, 'danger');
      },
    });
  }

  async leaveSquad(): Promise<void> {
    if (!this.squad) return;
    const alert = await this.alertCtrl.create({
      header: 'Salir del squad',
      message: '¿Seguro que quieres salir?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Salir',
          role: 'destructive',
          handler: async () => {
            const loading = await this.loadingCtrl.create({ message: 'Saliendo...' });
            await loading.present();
            this.api.leaveSquad(this.squad!.id).subscribe({
              next: async () => {
                await loading.dismiss();
                this.showToast('Has salido del squad.', 'medium');
                this.loadSquad();
              },
              error: async () => {
                await loading.dismiss();
                this.showToast('Error al salir del squad.', 'danger');
              },
            });
          },
        },
      ],
    });
    await alert.present();
  }

  openChat(): void {
    this.nav.navigateForward(`/chat/${this.squad!.id}`);
  }

  openMemberPhoto(member: SquadMember, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.selectedMember = member;
  }

  closePhotoModal(): void {
    this.selectedMember = null;
  }

  private async showToast(message: string, color: string): Promise<void> {
    const t = await this.toastCtrl.create({ message, duration: 3000, color, position: 'top' });
    await t.present();
  }
}
