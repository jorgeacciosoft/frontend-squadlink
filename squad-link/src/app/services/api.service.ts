import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface UserProfile {
  id: number;
  nombre: string;
  email: string;
  nivel: 'Scaled' | 'Intermediate' | 'RX';
  lat?: number;
  lng?: number;
  foto_url?: string;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

export interface RegisterPayload {
  nombre: string;
  email: string;
  password: string;
  nivel?: 'Scaled' | 'Intermediate' | 'RX';
  lat?: number;
  lng?: number;
  foto_url?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface NearbySquad {
  id: number;
  titulo: string;
  descripcion: string | null;
  nivel_requerido: 'Scaled' | 'Intermediate' | 'RX';
  creador_id: number;
  creador_nombre: string;
  max_miembros: number;
  distancia_km: number | null;
  foto_url?: string;
  es_miembro: boolean;
}

export interface SquadMember {
  id: number;
  nombre: string;
  foto_url?: string;
  nivel: 'Scaled' | 'Intermediate' | 'RX';
  squad_member?: { joined_at: string };
}

export interface SquadDetail {
  id: number;
  titulo: string;
  descripcion?: string;
  nivel_requerido: 'Scaled' | 'Intermediate' | 'RX';
  creador_id: number;
  max_miembros: number;
  lat?: number;
  lng?: number;
  foto_url?: string;
  creador: UserProfile;
  miembros: SquadMember[];
}

export interface ChatMessage {
  id: number;
  squad_id: number;
  user_id: number;
  contenido: string;
  tipo?: 'text' | 'image' | 'audio';
  url_media?: string;
  created_at: string;
  autor?: { id: number; nombre: string; foto_url?: string };
}

export interface CreateSquadPayload {
  titulo: string;
  descripcion?: string;
  nivel_requerido: 'Scaled' | 'Intermediate' | 'RX';
  lat?: number;
  lng?: number;
  max_miembros?: number;
  foto_url?: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // ---------- AUTH ----------

  register(payload: RegisterPayload): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/register`, payload);
  }

  login(payload: LoginPayload): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/login`, payload);
  }

  // ---------- PERFIL ----------

  getMe(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.baseUrl}/users/me`, { headers: this.authHeaders() });
  }

  updateMe(payload: Partial<Pick<UserProfile, 'nombre' | 'nivel' | 'lat' | 'lng'>>): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.baseUrl}/users/me`, payload, { headers: this.authHeaders() });
  }

  uploadAvatar(file: File): Observable<{ foto_url: string }> {
    const form = new FormData();
    form.append('foto', file);
    return this.http.post<{ foto_url: string }>(`${this.baseUrl}/users/me/avatar`, form, { headers: this.authHeadersNoContent() });
  }

  // ---------- SQUADS ----------

  getSquadsNearby(lat?: number, lng?: number): Observable<{ squads: NearbySquad[]; sinUbicacion: boolean }> {
    let params = new HttpParams();
    if (lat !== undefined && lng !== undefined) {
      params = params.set('lat', lat.toString()).set('lng', lng.toString());
    }
    return this.http.get<{ squads: NearbySquad[]; sinUbicacion: boolean }>(`${this.baseUrl}/squads/nearby`, { params, headers: this.authHeaders() });
  }

  getSquad(id: number): Observable<SquadDetail> {
    return this.http.get<SquadDetail>(`${this.baseUrl}/squads/${id}`);
  }

  createSquad(payload: CreateSquadPayload): Observable<{ squad: unknown }> {
    return this.http.post<{ squad: unknown }>(`${this.baseUrl}/squads`, payload, { headers: this.authHeaders() });
  }

  joinSquad(id: number): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.baseUrl}/squads/${id}/join`, {}, { headers: this.authHeaders() });
  }

  leaveSquad(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/squads/${id}/leave`, { headers: this.authHeaders() });
  }

  // ---------- CHAT ----------

  getMessages(squadId: number): Observable<ChatMessage[]> {
    return this.http.get<ChatMessage[]>(`${this.baseUrl}/squads/${squadId}/messages`, { headers: this.authHeaders() });
  }

  uploadChatMedia(squadId: number, file: File): Observable<{ url: string }> {
    const form = new FormData();
    form.append('media', file);
    return this.http.post<{ url: string }>(`${this.baseUrl}/squads/${squadId}/messages/media`, form, { headers: this.authHeadersNoContent() });
  }

  uploadSquadImage(file: File): Observable<{ foto_url: string }> {
    const form = new FormData();
    form.append('imagen', file);
    return this.http.post<{ foto_url: string }>(`${this.baseUrl}/squads/image/upload`, form, { headers: this.authHeadersNoContent() });
  }

  updateSquadPhoto(squadId: number, foto_url: string): Observable<{ foto_url: string }> {
    return this.http.patch<{ foto_url: string }>(`${this.baseUrl}/squads/${squadId}/photo`, { foto_url }, { headers: this.authHeaders() });
  }

  // ---------- HELPERS ----------

  private authHeaders(): HttpHeaders {
    const token = localStorage.getItem('sl_token') ?? '';
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  private authHeadersNoContent(): HttpHeaders {
    // Para FormData no se pone Content-Type (el browser lo pone automáticamente con boundary)
    const token = localStorage.getItem('sl_token') ?? '';
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  saveSession(response: AuthResponse): void {
    localStorage.setItem('sl_token', response.token);
    localStorage.setItem('sl_user', JSON.stringify(response.user));
  }

  clearSession(): void {
    localStorage.removeItem('sl_token');
    localStorage.removeItem('sl_user');
  }

  getStoredUser(): UserProfile | null {
    const raw = localStorage.getItem('sl_user');
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('sl_token');
  }
}

