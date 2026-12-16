'use client';

import { useEffect, useRef } from 'react';
import { Trip, Parada, Alojamiento } from '@/types';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: '/vendor/leaflet/marker-icon-2x.png',
  iconUrl: '/vendor/leaflet/marker-icon.png',
  shadowUrl: '/vendor/leaflet/marker-shadow.png',
});

interface TripMapProps {
  trip: Trip;
  className?: string;
  height?: number;
  readonly?: boolean;
}

const COLOR_IDA = '#F2B705'; // --ruta
const COLOR_VUELTA = '#0E7C86'; // --lake
const COLOR_ALOJ = '#2E7D4F'; // --green

export function TripMap({ trip, className, height = 400, readonly = true }: TripMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    const map = L.map(mapRef.current, { zoomControl: true, scrollWheelZoom: !readonly }).setView(
      [-38, -65],
      4
    );
    mapInstance.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const bounds: L.LatLngExpression[] = [];

    // Ruta IDA
    if (trip.ruta?.ida.length) {
      const coords = trip.ruta.ida.map(p => [p.lat, p.lng] as L.LatLngExpression);
      L.polyline(coords, { color: COLOR_IDA, weight: 4, opacity: 0.9, dashArray: undefined }).addTo(
        map
      );
      bounds.push(...coords);
      trip.ruta.ida.forEach(p => {
        const icon = L.divIcon({
          className: 'trip-marker',
          html: `<div style="background:${COLOR_IDA};width:12px;height:12px;border-radius:50%;border:2px solid white;box-shadow:0 1px 3px rgba(0,0,0,0.3)"></div>`,
          iconSize: [12, 12],
        });
        L.marker([p.lat, p.lng], { icon })
          .addTo(map)
          .bindPopup(
            `<b>${p.tipo}</b>: ${p.lugar}${p.horas ? `<br>${p.horas.toFixed(1)} h` : ''}${p.km ? `<br>${Math.round(p.km)} km` : ''}`
          );
      });
    }

    // Ruta VUELTA
    if (trip.ruta?.vuelta.length) {
      const coords = trip.ruta.vuelta.map(p => [p.lat, p.lng] as L.LatLngExpression);
      L.polyline(coords, { color: COLOR_VUELTA, weight: 4, opacity: 0.9, dashArray: '8,8' }).addTo(
        map
      );
      bounds.push(...coords);
      trip.ruta.vuelta.forEach(p => {
        const icon = L.divIcon({
          className: 'trip-marker',
          html: `<div style="background:${COLOR_VUELTA};width:12px;height:12px;border-radius:50%;border:2px solid white;box-shadow:0 1px 3px rgba(0,0,0,0.3)"></div>`,
          iconSize: [12, 12],
        });
        L.marker([p.lat, p.lng], { icon })
          .addTo(map)
          .bindPopup(`<b>${p.tipo}</b>: ${p.lugar}${p.horas ? `<br>${p.horas.toFixed(1)} h` : ''}`);
      });
    }

    // Alojamientos
    trip.alojamientos.forEach(a => {
      if (a.lat && a.lng) {
        const isBase = a.rol.toLowerCase().includes('base');
        const icon = L.divIcon({
          className: 'trip-marker',
          html: `<div style="background:${COLOR_ALOJ};width:14px;height:14px;border-radius:50%;border:3px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.4)"></div>`,
          iconSize: [14, 14],
        });
        L.marker([a.lat, a.lng], { icon })
          .addTo(map)
          .bindPopup(
            `<b>${a.rol}</b>: ${a.nombre}<br>${a.localidad}<br>${a.noches} noche${a.noches > 1 ? 's' : ''} · ${a.precio_noche.toLocaleString('es-AR')}/noche`
          );
        bounds.push([a.lat, a.lng]);
      }
    });

    if (bounds.length) map.fitBounds(bounds, { padding: [40, 40] });

    return () => {
      map.remove();
      mapInstance.current = null;
    };
  }, [trip, readonly]);

  return <div ref={mapRef} className={className} style={{ height, width: '100%' }} />;
}
