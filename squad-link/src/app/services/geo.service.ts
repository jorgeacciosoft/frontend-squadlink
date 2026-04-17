import { Injectable } from '@angular/core';
import { Geolocation, Position } from '@capacitor/geolocation';

export interface Coordinates {
  lat: number;
  lng: number;
}

@Injectable({ providedIn: 'root' })
export class GeoService {
  /**
   * Solicita permisos y obtiene la posición actual del dispositivo.
   */
  async getCurrentPosition(): Promise<Coordinates> {
    // En navegador de escritorio usa la API nativa del browser
    if (!('cordova' in window) && !('Capacitor' in window && (window as any).Capacitor?.isNativePlatform())) {
      return new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
          () => reject(new Error('Permiso de ubicación denegado.')),
          { enableHighAccuracy: true, timeout: 10000 }
        );
      });
    }

    const permission = await Geolocation.requestPermissions();

    if (permission.location !== 'granted') {
      throw new Error('Permiso de ubicación denegado.');
    }

    const position: Position = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 10000,
    });

    return {
      lat: position.coords.latitude,
      lng: position.coords.longitude,
    };
  }

  /**
   * Distancia en km entre dos coordenadas (Haversine).
   */
  distanceKm(from: Coordinates, to: Coordinates): number {
    const R = 6371;
    const dLat = this.toRad(to.lat - from.lat);
    const dLng = this.toRad(to.lng - from.lng);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(from.lat)) *
        Math.cos(this.toRad(to.lat)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  private toRad(value: number): number {
    return (value * Math.PI) / 180;
  }
}
