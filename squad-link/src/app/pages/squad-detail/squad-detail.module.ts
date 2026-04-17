import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { RouterModule, Routes } from '@angular/router';
import { SquadDetailPage } from './squad-detail.page';
import { MemberPhotoModalComponent } from './member-photo-modal.component';

const routes: Routes = [{ path: '', component: SquadDetailPage }];

@NgModule({
  declarations: [SquadDetailPage, MemberPhotoModalComponent],
  imports: [CommonModule, IonicModule, RouterModule.forChild(routes)],
})
export class SquadDetailPageModule {}
