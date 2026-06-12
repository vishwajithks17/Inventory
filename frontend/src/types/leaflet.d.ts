interface LLatLng {
  lat: number;
  lng: number;
}

interface LMap {
  setView(latlng: LLatLng, zoom: number): this;
  flyTo(latlng: LLatLng, zoom: number): this;
  on(event: string, handler: (e: LEvent) => void): this;
  remove(): void;
}

interface LTileLayer {
  addTo(map: LMap): this;
}

interface LMarker {
  addTo(map: LMap): this;
  setLatLng(latlng: LLatLng): this;
  getLatLng(): LLatLng;
  on(event: string, handler: (e: LEvent) => void): this;
}

interface LDivIcon {}

interface LEvent {
  latlng?: LLatLng;
  target?: LMarker;
}

declare const L: {
  map(element: HTMLElement, options?: { center?: LLatLng; zoom?: number; zoomControl?: boolean }): LMap;
  tileLayer(url: string, options?: { attribution?: string; maxZoom?: number }): LTileLayer;
  marker(latlng: LLatLng, options?: { draggable?: boolean; icon?: LDivIcon }): LMarker;
  divIcon(options: { className?: string; html?: string; iconSize?: [number, number]; iconAnchor?: [number, number] }): LDivIcon;
};
