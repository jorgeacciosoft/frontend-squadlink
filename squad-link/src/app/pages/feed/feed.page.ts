import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ToastController } from '@ionic/angular';
import { ApiService, NearbySquad, UserProfile } from '../../services/api.service';
import { GeoService } from '../../services/geo.service';

@Component({
  selector: 'app-feed',
  templateUrl: './feed.page.html',
  styleUrls: ['./feed.page.scss'],
  standalone: false,
})
export class FeedPage implements OnInit {
  squads: NearbySquad[] = [];
  loading = true;
  sinUbicacion = false;
  currentUser: UserProfile | null = null;

  readonly nivelColorMap: Record<string, string> = {
    Scaled: 'success',
    Intermediate: 'warning',
    RX: 'danger',
  };

  constructor(
    private apiService: ApiService,
    private geoService: GeoService,
    private router: Router,
    private toastCtrl: ToastController
  ) {}

  ngOnInit(): void {
    this.currentUser = this.apiService.getStoredUser();
    this.loadNearbySquads();
  }

  async loadNearbySquads(): Promise<void> {
    this.loading = true;
    this.sinUbicacion = false;

    let lat: number | undefined;
    let lng: number | undefined;

    try {
      const coords = await this.geoService.getCurrentPosition();
      lat = coords.lat;
      lng = coords.lng;
    } catch {
      // Sin GPS — cargamos igual todos los squads
      this.sinUbicacion = true;
    }

    this.apiService.getSquadsNearby(lat, lng).subscribe({
      next: (res) => {
        this.squads = res.squads;
        this.sinUbicacion = res.sinUbicacion;
        this.loading = false;
      },
      error: async () => {
        this.loading = false;
        await this.showToast('Error al cargar los squads.', 'danger');
      },
    });
  }

  async handleRefresh(event: CustomEvent): Promise<void> {
    await this.loadNearbySquads();
    (event.target as HTMLIonRefresherElement).complete();
  }

  openSquad(squad: NearbySquad): void {
    if (squad.es_miembro) {
      this.router.navigate(['/chat', squad.id]);
    } else {
      this.router.navigate(['/squad', squad.id]);
    }
  }

  openProfile(): void {
    this.router.navigate(['/profile']);
  }

  logout(): void {
    this.apiService.clearSession();
    this.router.navigate(['/login'], { replaceUrl: true });
  }

  get skeletons(): number[] {
    return [1, 2, 3];
  }

  private async showToast(message: string, color: string): Promise<void> {
    const toast = await this.toastCtrl.create({ message, duration: 3000, color, position: 'bottom' });
    await toast.present();
  }
}
