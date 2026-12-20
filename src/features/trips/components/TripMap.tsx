import { useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const markerIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export function TripMap({ latitude, longitude, onChange, onClear }: {
  latitude: number | null;
  longitude: number | null;
  onChange: (lat: number, lng: number) => void;
  onClear: () => void;
}) {
  const [pos, setPos] = useState<[number, number] | null>(
    latitude != null && longitude != null ? [latitude, longitude] : null
  );

  const handlePick = (lat: number, lng: number) => {
    setPos([lat, lng]);
    onChange(lat, lng);
  };

  return (
    <div className="space-y-2">
      <div className="h-64 rounded-lg overflow-hidden border border-primary/60">
        <MapContainer center={pos ?? [0, 0]} zoom={pos ? 10 : 2} style={{ height: '100%', width: '100%' }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
          <ClickHandler onPick={handlePick} />
          {pos && <Marker position={pos} icon={markerIcon} />}
        </MapContainer>
      </div>
      {pos && (
        <button type="button" onClick={() => { setPos(null); onClear(); }} className="text-xs text-muted hover:text-red-600">
          Limpiar ubicación
        </button>
      )}
      <p className="text-xs text-muted">Haz clic en el mapa para seleccionar una ubicación.</p>
    </div>
  );
}