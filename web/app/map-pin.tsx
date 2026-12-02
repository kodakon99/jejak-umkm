"use client";
// Google map where the owner taps or drags a pin; the pin's spot is turned into an address.
// Billed per map load and per geocode (both inside Google's monthly free amount at our scale),
// so the map only loads when the owner opens it.
import { useEffect, useRef, useState } from "react";
import type { Lang, T } from "@/lib/i18n";

export type Pin = { address: string; lat: number; lng: number };

const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
const JAKARTA = { lat: -6.2, lng: 106.816 };

let loading: Promise<void> | null = null;
function loadMaps(lang: Lang) {
  loading ??= new Promise<void>((resolve, reject) => {
    // With loading=async the script's onload fires before google.maps is usable; Google calls `callback` when it is.
    (window as unknown as Record<string, () => void>).__jejakMapsReady = resolve;
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${KEY}&loading=async&language=${lang}&region=ID&v=weekly&callback=__jejakMapsReady`;
    s.async = true;
    s.onerror = () => { loading = null; reject(new Error("maps")); };
    document.head.append(s);
  });
  return loading;
}

export function MapPin({ value, onPick, lang, t }: { value: Partial<Pin>; onPick: (p: Pin) => void; lang: Lang; t: T }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">(KEY ? "loading" : "error");
  // The latest props without re-creating the map on every keystroke.
  const latest = useRef({ value, onPick });
  useEffect(() => { latest.current = { value, onPick }; });
  const g = useRef<{ map: google.maps.Map; marker: google.maps.Marker; geocoder: google.maps.Geocoder } | null>(null);

  useEffect(() => {
    if (!KEY) return;
    let dead = false;
    (async () => {
      await loadMaps(lang);
      const [{ Map }, { Marker }, { Geocoder }] = await Promise.all([
        google.maps.importLibrary("maps") as Promise<google.maps.MapsLibrary>,
        google.maps.importLibrary("marker") as Promise<google.maps.MarkerLibrary>,
        google.maps.importLibrary("geocoding") as Promise<google.maps.GeocodingLibrary>,
      ]);
      if (dead || !box.current) return;
      const geocoder = new Geocoder();
      const { value: v } = latest.current;
      const start = v.lat != null && v.lng != null ? { lat: v.lat, lng: v.lng } : null;
      const map = new Map(box.current, { center: start ?? JAKARTA, zoom: start ? 17 : 11, streetViewControl: false, mapTypeControl: false, gestureHandling: "greedy" });
      // ponytail: classic Marker is deprecated in favor of AdvancedMarkerElement, which needs a Map ID; switch when Google removes it.
      const marker = new Marker({ map, position: start, draggable: true });
      g.current = { map, marker, geocoder };
      const place = async (pos: google.maps.LatLng) => {
        marker.setPosition(pos);
        const r = await geocoder.geocode({ location: pos, language: lang }).catch(() => null);
        const { lat, lng } = pos.toJSON();
        latest.current.onPick({ address: r?.results[0]?.formatted_address ?? `${lat.toFixed(6)}, ${lng.toFixed(6)}`, lat, lng });
      };
      map.addListener("click", (e: google.maps.MapMouseEvent) => e.latLng && place(e.latLng));
      marker.addListener("dragend", (e: google.maps.MapMouseEvent) => e.latLng && place(e.latLng));
      setState("ready");
    })().catch(() => !dead && setState("error"));
    return () => { dead = true; };
  }, [lang]);

  // Typed address with no pin yet (typing clears the pin): once the owner pauses, move the pin there.
  // Keeps the owner's own wording; only the coordinates come from Google. One geocode per pause, not per key.
  const typed = value.lat == null ? value.address?.trim() : undefined;
  useEffect(() => {
    if (state !== "ready" || !typed || !g.current) return;
    const { map, marker, geocoder } = g.current;
    let stale = false;
    const timer = setTimeout(async () => {
      const r = await geocoder.geocode({ address: typed, region: "ID" }).catch(() => null);
      const loc = r?.results[0]?.geometry.location;
      if (stale || !loc) return;
      map.setCenter(loc);
      map.setZoom(17);
      marker.setPosition(loc);
      latest.current.onPick({ address: latest.current.value.address ?? typed, ...loc.toJSON() });
    }, 800);
    return () => { stale = true; clearTimeout(timer); };
  }, [typed, state]);

  if (state === "error") return <small>{t("Peta tidak bisa dibuka. Tulis alamatnya saja.", "The map couldn't load. Type the address instead.")}</small>;
  return (
    <>
      <div ref={box} className="map" aria-label={t("Peta untuk menaruh pin lokasi", "Map for placing the location pin")} />
      <small>{state === "loading"
        ? t("Memuat peta…", "Loading the map…")
        : t("Ketuk peta atau geser pin ke lokasinya. Peta dari Google: titik pin dikirim ke Google untuk mencari alamatnya.", "Tap the map or drag the pin to the spot. The map is from Google: the pin's location is sent to Google to look up the address.")}</small>
    </>
  );
}

export const mapsLink = (p: Partial<Pin>) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.lat != null && p.lng != null ? `${p.lat},${p.lng}` : p.address ?? "")}`;
