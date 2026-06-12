import { useState, useEffect, useRef, useCallback } from "react";
import ReactDOM from "react-dom";
import styles from "./MapPickerOverlay.module.scss";

export interface DeliveryLocation {
  lat: number;
  lng: number;
  label: string;
}

interface Props {
  initialLocation?: DeliveryLocation;
  onConfirm: (location: DeliveryLocation) => void;
  onClose: () => void;
}

const DEFAULT_CENTER: LLatLng = { lat: 12.9716, lng: 77.5946 };

const PIN_ICON_HTML = `
  <div style="width:22px;height:32px;position:relative;">
    <div style="width:22px;height:22px;background:#ef4444;border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,.4);">
      <div style="width:8px;height:8px;background:#fff;border-radius:50%;
        position:absolute;top:7px;left:7px;"></div>
    </div>
    <div style="width:6px;height:10px;background:#ef4444;position:absolute;
      bottom:0;left:8px;clip-path:polygon(0 0,100% 0,50% 100%)"></div>
  </div>`;

function loadLeaflet(): Promise<void> {
  if ((window as { __leafletLoaded?: boolean }).__leafletLoaded) return Promise.resolve();
  const existingScript = document.getElementById("leaflet-js");
  if (existingScript) {
    return new Promise((resolve) => existingScript.addEventListener("load", () => resolve()));
  }
  return new Promise((resolve, reject) => {
    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }
    const script = document.createElement("script");
    script.id = "leaflet-js";
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.onload = () => {
      (window as { __leafletLoaded?: boolean }).__leafletLoaded = true;
      resolve();
    };
    script.onerror = () => reject(new Error("Failed to load Leaflet"));
    document.head.appendChild(script);
  });
}

async function fetchAddress(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      { headers: { "Accept-Language": "en" } }
    );
    const data = await res.json() as { display_name?: string };
    return data.display_name ?? `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  } catch {
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  }
}

export function MapPickerOverlay({ initialLocation, onConfirm, onClose }: Readonly<Props>) {
  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LMap | null>(null);
  const markerRef = useRef<LMarker | null>(null);

  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [markerPos, setMarkerPos] = useState<LLatLng>(
    initialLocation ? { lat: initialLocation.lat, lng: initialLocation.lng } : DEFAULT_CENTER
  );
  const [label, setLabel] = useState(initialLocation?.label ?? "");
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [geoError, setGeoError] = useState("");
  const [isApproxLocation, setIsApproxLocation] = useState(false);

  useEffect(() => {
    loadLeaflet().then(() => setIsLoaded(true)).catch(() => setLoadError(true));
  }, []);

  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    setIsGeocoding(true);
    const address = await fetchAddress(lat, lng);
    setLabel(address);
    setIsGeocoding(false);
  }, []);

  const movePin = useCallback((lat: number, lng: number, keepApprox = false) => {
    if (!keepApprox) setIsApproxLocation(false);
    setMarkerPos({ lat, lng });
    markerRef.current?.setLatLng({ lat, lng });
    reverseGeocode(lat, lng);
  }, [reverseGeocode]);

  useEffect(() => {
    if (!isLoaded || !mapDivRef.current) return;

    const center = initialLocation
      ? { lat: initialLocation.lat, lng: initialLocation.lng }
      : DEFAULT_CENTER;

    const pinIcon = L.divIcon({
      className: "",
      html: PIN_ICON_HTML,
      iconSize: [22, 32],
      iconAnchor: [11, 32],
    });

    const map = L.map(mapDivRef.current, {
      center,
      zoom: initialLocation ? 16 : 14,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker(center, { draggable: true, icon: pinIcon }).addTo(map);

    marker.on("dragend", (e: LEvent) => {
      const pos = e.target?.getLatLng();
      if (pos) movePin(pos.lat, pos.lng);
    });

    map.on("click", (e: LEvent) => {
      if (e.latlng) movePin(e.latlng.lat, e.latlng.lng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    if (!initialLocation) reverseGeocode(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded]);

  const applyIPLocation = useCallback(async () => {
    try {
      const res = await fetch("https://ipapi.co/json/");
      const data = await res.json() as { latitude?: number; longitude?: number; error?: boolean };
      if (!data.error && data.latitude != null && data.longitude != null) {
        movePin(data.latitude, data.longitude, true);
        mapRef.current?.flyTo({ lat: data.latitude, lng: data.longitude }, 13);
        setIsApproxLocation(true);
      } else {
        setGeoError("Could not determine your location — drag the pin manually");
      }
    } catch {
      setGeoError("Could not determine your location — drag the pin manually");
    } finally {
      setIsLocating(false);
    }
  }, [movePin]);

  const handleUseCurrentLocation = useCallback(() => {
    setGeoError("");
    setIsApproxLocation(false);
    setIsLocating(true);

    if (!navigator.geolocation || !window.isSecureContext) {
      applyIPLocation();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude: lat, longitude: lng } }) => {
        setIsLocating(false);
        movePin(lat, lng);
        mapRef.current?.flyTo({ lat, lng }, 17);
      },
      (err) => {
        if (err.code === 1) {
          setIsLocating(false);
          setGeoError("Location access denied — enable location in browser settings");
        } else {
          applyIPLocation();
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }, [movePin, applyIPLocation]);

  const handleConfirm = useCallback(() => {
    onConfirm({
      lat: markerPos.lat,
      lng: markerPos.lng,
      label: label || `${markerPos.lat.toFixed(6)}, ${markerPos.lng.toFixed(6)}`,
    });
  }, [markerPos, label, onConfirm]);

  const overlay = (
    <div className={styles.overlay}>
      <div className={styles.topBar}>
        <button className={styles.closeBtn} onClick={onClose} aria-label="Close map">✕</button>
        <span className={styles.title}>Pin Delivery Location</span>
        <button className={styles.currentLocBtn} onClick={handleUseCurrentLocation} disabled={isLocating}>
          {isLocating ? "Locating…" : "⊕ Use Current Location"}
        </button>
      </div>

      {loadError ? (
        <div className={styles.mapError}>Failed to load map. Check your internet connection.</div>
      ) : !isLoaded ? (
        <div className={styles.mapLoading}>Loading map…</div>
      ) : null}

      <div
        ref={mapDivRef}
        className={styles.mapCanvas}
        style={{ display: isLoaded && !loadError ? "block" : "none" }}
      />

      <div className={styles.bottomSheet}>
        {isApproxLocation && (
          <p className={styles.approxNotice}>
            Approximate location — drag the pin to your exact delivery address
          </p>
        )}
        {geoError && <p className={styles.geoError}>{geoError}</p>}
        <p className={styles.addressLabel}>
          {isGeocoding ? "Getting address…" : label || "Drag the pin or tap the map to select a location"}
        </p>
        {!isGeocoding && label && (
          <p className={styles.coords}>
            {markerPos.lat.toFixed(4)}° N, {markerPos.lng.toFixed(4)}° E
          </p>
        )}
        <div className={styles.actions}>
          <button className={styles.cancelBtn} onClick={onClose}>Cancel</button>
          <button className={styles.confirmBtn} onClick={handleConfirm} disabled={isGeocoding}>
            Confirm Location
          </button>
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(overlay, document.body);
}
