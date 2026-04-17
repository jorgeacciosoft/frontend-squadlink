import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { ApiService, ChatMessage, UserProfile, SquadMember } from '../../services/api.service';
import { SocketService } from '../../services/socket.service';
import { ActionSheetController, ToastController } from '@ionic/angular';

@Component({
  selector: 'app-chat',
  templateUrl: './chat.page.html',
  styleUrls: ['./chat.page.scss'],
  standalone: false,
})
export class ChatPage implements OnInit, OnDestroy, AfterViewChecked {
  @ViewChild('messagesEnd') private messagesEnd!: ElementRef;
  @ViewChild('photoInput') private photoInput!: ElementRef<HTMLInputElement>;
  @ViewChild('galleryInput') private galleryInput!: ElementRef<HTMLInputElement>;
  @ViewChild('pdfInput') private pdfInput!: ElementRef<HTMLInputElement>;

  squadId!: number;
  squadName = 'Chat';
  squadFoto: string | null = null;
  squadMembersCount = 0;
  squadCreadorId: number | null = null;
  squadDescripcion: string | null = null;
  squadMembers: SquadMember[] = [];
  isMember = false;
  showGroupInfo = false;
  messages: ChatMessage[] = [];
  newMessage = '';
  loading = true;
  isRecording = false;
  currentUser: UserProfile | null = null;
  selectedContact: { id: number; nombre: string; foto_url?: string; nivel?: string } | null = null;
  viewingPhoto: string | null = null;
  viewingGroupPhoto = false;
  private msgSub?: Subscription;
  private shouldScroll = false;
  private mediaRecorder?: MediaRecorder;
  private audioChunks: Blob[] = [];
  private recordingTimer: any;

  constructor(
    private route: ActivatedRoute,
    private api: ApiService,
    private socket: SocketService,
    private toastCtrl: ToastController,
    private actionSheet: ActionSheetController
  ) {}

  ngOnInit(): void {
    this.currentUser = this.api.getStoredUser();
    this.squadId = parseInt(this.route.snapshot.paramMap.get('id') ?? '0');

    this.api.getSquad(this.squadId).subscribe({
      next: (squad) => {
        this.squadName = squad.titulo;
        this.squadFoto = squad.foto_url ?? null;
        this.squadDescripcion = squad.descripcion ?? null;
        this.squadCreadorId = squad.creador_id;
        this.squadMembers = squad.miembros ?? [];
        this.squadMembersCount = this.squadMembers.length;
        this.isMember = this.squadMembers.some((m) => m.id === this.currentUser?.id);
      },
      error: () => { this.squadName = 'Chat'; },
    });

    this.api.getMessages(this.squadId).subscribe({
      next: (msgs) => {
        this.messages = msgs;
        this.loading = false;
        this.shouldScroll = true;
      },
      error: () => {
        this.loading = false;
        this.showToast('No se pudo cargar el chat.', 'danger');
      },
    });

    this.socket.connect();
    this.socket.joinSquad(this.squadId);

    this.msgSub = this.socket.onNewMessage().subscribe((msg) => {
      this.messages.push(msg);
      this.shouldScroll = true;
    });
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  ngOnDestroy(): void {
    this.socket.leaveSquad(this.squadId);
    this.msgSub?.unsubscribe();
  }

  // ── Date separator ────────────────────────────────────────────
  getDaySeparator(msg: ChatMessage, index: number): string | null {
    if (index === 0) return this.formatDateLabel(msg.created_at);
    const prev = this.messages[index - 1];
    if (this.isSameDay(prev.created_at, msg.created_at)) return null;
    return this.formatDateLabel(msg.created_at);
  }

  private isSameDay(a: string, b: string): boolean {
    const da = new Date(a);
    const db = new Date(b);
    return da.getFullYear() === db.getFullYear() &&
           da.getMonth() === db.getMonth() &&
           da.getDate() === db.getDate();
  }

  private formatDateLabel(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (this.isSameDay(dateStr, now.toISOString())) return 'Hoy';
    if (this.isSameDay(dateStr, yesterday.toISOString())) return 'Ayer';
    return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  // ── Text send ─────────────────────────────────────────────────
  send(): void {
    const contenido = this.newMessage.trim();
    if (!contenido) return;
    this.socket.sendMessage(this.squadId, contenido, 'text');
    this.newMessage = '';
  }

  onEnter(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.send();
    }
  }

  // ── + Attach menu ─────────────────────────────────────────────
  async openAttachMenu(): Promise<void> {
    const sheet = await this.actionSheet.create({
      cssClass: 'attach-sheet',
      buttons: [
        {
          text: 'Galería',
          icon: 'images-outline',
          handler: () => this.galleryInput.nativeElement.click(),
        },
        {
          text: 'Documento (PDF)',
          icon: 'document-outline',
          handler: () => this.pdfInput.nativeElement.click(),
        },
        {
          text: 'Mi ubicación',
          icon: 'location-outline',
          handler: () => this.sendLocation(),
        },
        { text: 'Cancelar', role: 'cancel' },
      ],
    });
    await sheet.present();
  }

  private sendLocation(): void {
    if (!navigator.geolocation) {
      this.showToast('Tu navegador no soporta geolocalización.', 'warning');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const url = `https://maps.google.com/maps?q=${lat},${lng}`;
        this.socket.sendMessage(this.squadId, `📍 Mi ubicación: ${url}`, 'text');
      },
      () => this.showToast('No se pudo obtener la ubicación.', 'danger'),
      { timeout: 10000, enableHighAccuracy: true }
    );
  }

  // ── Camera (foto instantánea) ─────────────────────────────────
  openCamera(): void {
    this.photoInput.nativeElement.click();
  }

  onPhotoSelected(event: Event): void {
    this.handleFileInput(event);
  }

  onGallerySelected(event: Event): void {
    this.handleFileInput(event);
  }

  onPdfSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input?.files?.[0];
    if (!file) return;
    this.api.uploadChatMedia(this.squadId, file).subscribe({
      next: (res) => {
        this.socket.sendMessage(this.squadId, `📎 ${file.name}`, 'text');
        // También enviamos la URL como mensaje separado para que se pueda abrir
        this.socket.sendMessage(this.squadId, res.url, 'text');
        input.value = '';
      },
      error: () => this.showToast('Error al enviar el documento.', 'danger'),
    });
  }

  private handleFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input?.files?.[0];
    if (!file) return;
    this.api.uploadChatMedia(this.squadId, file).subscribe({
      next: (res) => {
        this.socket.sendMessage(this.squadId, '', 'image', res.url);
        input.value = '';
      },
      error: () => this.showToast('Error al enviar la foto.', 'danger'),
    });
  }

  // ── Mic: mantener pulsado = grabar, soltar = enviar ───────────
  onMicStart(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.startRecording();
  }

  onMicEnd(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.isRecording) this.stopRecording();
  }

  onMicLeave(): void {
    if (this.isRecording) this.stopRecording();
  }

  private async startRecording(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.showToast('Tu navegador no soporta grabación de audio (requiere HTTPS).', 'warning');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.audioChunks = [];
      // Elegir formato soportado por el navegador
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')
        ? 'audio/ogg;codecs=opus'
        : '';
      this.mediaRecorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.audioChunks.push(e.data);
      };
      this.mediaRecorder.start();
      this.isRecording = true;
    } catch (err: any) {
      const name: string = err?.name ?? '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        this.showToast('Permiso de micrófono denegado. Actívalo en los ajustes del navegador.', 'warning');
      } else if (name === 'NotFoundError') {
        this.showToast('No se encontró micrófono en este dispositivo.', 'warning');
      } else {
        this.showToast('No se pudo acceder al micrófono.', 'danger');
      }
    }
  }

  private stopRecording(): void {
    if (!this.mediaRecorder) return;
    this.mediaRecorder.onstop = () => {
      const blob = new Blob(this.audioChunks, { type: 'audio/webm' });
      const file = new File([blob], `audio_${Date.now()}.webm`, { type: 'audio/webm' });
      this.api.uploadChatMedia(this.squadId, file).subscribe({
        next: (res) => this.socket.sendMessage(this.squadId, '', 'audio', res.url),
        error: () => this.showToast('Error al enviar el audio.', 'danger'),
      });
      this.mediaRecorder?.stream.getTracks().forEach((t) => t.stop());
    };
    this.mediaRecorder.stop();
    this.isRecording = false;
  }

  openGroupInfo(): void {
    this.showGroupInfo = true;
  }

  closeGroupInfo(): void {
    this.showGroupInfo = false;
  }

  openGroupMemberContact(member: SquadMember): void {
    this.selectedContact = { id: member.id, nombre: member.nombre, foto_url: member.foto_url, nivel: member.nivel };
  }

  onGroupPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input?.files?.[0];
    if (!file) return;
    this.api.uploadSquadImage(file).subscribe({
      next: (res) => {
        this.api.updateSquadPhoto(this.squadId, res.foto_url).subscribe({
          next: () => {
            this.squadFoto = res.foto_url;
            this.showToast('Foto del grupo actualizada.', 'success');
          },
          error: () => this.showToast('Error al guardar la foto.', 'danger'),
        });
        input.value = '';
      },
      error: () => this.showToast('Error al subir la imagen.', 'danger'),
    });
  }

  openContactInfo(autor: { id: number; nombre: string; foto_url?: string; nivel?: string }): void {
    this.selectedContact = autor;
  }

  closeContactInfo(): void {
    this.selectedContact = null;
    this.viewingPhoto = null;
  }

  openFullPhoto(url: string, event: Event): void {
    event.stopPropagation();
    this.viewingPhoto = url;
  }

  closeFullPhoto(event: Event): void {
    event.stopPropagation();
    this.viewingPhoto = null;
  }

  isMine(msg: ChatMessage): boolean {
    return msg.autor?.id === this.currentUser?.id;
  }

  private scrollToBottom(): void {
    try {
      this.messagesEnd.nativeElement.scrollIntoView({ behavior: 'smooth' });
    } catch {}
  }

  private async showToast(message: string, color: string): Promise<void> {
    const t = await this.toastCtrl.create({ message, duration: 3000, color, position: 'top' });
    await t.present();
  }
}

