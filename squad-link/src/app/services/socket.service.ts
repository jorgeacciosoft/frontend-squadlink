import { Injectable, OnDestroy } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../environments/environment';
import { ChatMessage } from './api.service';

// La URL base sin /api
const SOCKET_URL = environment.apiUrl.replace('/api', '');

@Injectable({ providedIn: 'root' })
export class SocketService implements OnDestroy {
  private socket: Socket | null = null;
  private currentSquadId: number | null = null;

  connect(): void {
    if (this.socket?.connected) return;
    const token = localStorage.getItem('sl_token') ?? '';
    this.socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
    });
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
    this.currentSquadId = null;
  }

  joinSquad(squadId: number): void {
    if (this.currentSquadId === squadId) return;
    if (this.currentSquadId !== null) {
      this.socket?.emit('leave_squad', this.currentSquadId);
    }
    this.socket?.emit('join_squad', squadId);
    this.currentSquadId = squadId;
  }

  leaveSquad(squadId: number): void {
    this.socket?.emit('leave_squad', squadId);
    this.currentSquadId = null;
  }

  sendMessage(squadId: number, contenido: string, tipo?: 'text' | 'image' | 'audio', url_media?: string): void {
    this.socket?.emit('send_message', { squadId, contenido, tipo, url_media });
  }

  onNewMessage(): Observable<ChatMessage> {
    return new Observable((observer) => {
      this.socket?.on('new_message', (msg: ChatMessage) => observer.next(msg));
      return () => this.socket?.off('new_message');
    });
  }

  onError(): Observable<{ message: string }> {
    return new Observable((observer) => {
      this.socket?.on('error', (err: { message: string }) => observer.next(err));
      return () => this.socket?.off('error');
    });
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}
