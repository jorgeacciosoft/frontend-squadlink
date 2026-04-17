import { Component, Input } from '@angular/core';
import { ModalController } from '@ionic/angular';
import { SquadMember } from '../../services/api.service';

@Component({
  selector: 'app-member-photo-modal',
  standalone: false,
  template: `
    <ion-header>
      <ion-toolbar style="--background: #0a0a0a; --color: #fff; --border-color: #242424; border-bottom: 1px solid #242424;">
        <ion-buttons slot="start">
          <ion-button (click)="dismiss()" style="color: #39ff14;">
            <ion-icon name="close-outline"></ion-icon>
          </ion-button>
        </ion-buttons>
        <ion-title style="color: #fff; font-weight: 700;">{{ member?.nombre }}</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="dismiss()" fill="clear" style="color: #39ff14; font-weight: 600;">
            Cerrar
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content style="--background: #0a0a0a;" (click)="$event.stopPropagation()">
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 16px; height: 100%;">
        <div style="width: 90%; border-radius: 12px; overflow: hidden; background: #141414; border: 1px solid #242424; margin-bottom: 20px;">
          <img
            *ngIf="member?.foto_url"
            [src]="member!.foto_url"
            [alt]="member?.nombre"
            style="width: 100%; height: auto; display: block; object-fit: contain;" />
          <div *ngIf="!member?.foto_url" style="display: flex; justify-content: center; align-items: center; padding: 40px;">
            <ion-icon name="person-circle-outline" style="font-size: 100px; color: #888;"></ion-icon>
          </div>
        </div>
        <div style="text-align: center;" *ngIf="member">
          <h2 style="color: #fff; font-weight: 700; font-size: 1.4rem; margin: 0 0 12px 0;">{{ member.nombre }}</h2>
          <ion-badge
            [color]="member.nivel === 'RX' ? 'danger' : member.nivel === 'Intermediate' ? 'warning' : 'success'"
            style="font-size: 13px; padding: 5px 12px;">
            {{ member.nivel }}
          </ion-badge>
        </div>
      </div>
    </ion-content>
  `,
})
export class MemberPhotoModalComponent {
  @Input() member: SquadMember | null = null;

  constructor(private modalCtrl: ModalController) {}

  dismiss(): void {
    this.modalCtrl.dismiss();
  }
}
