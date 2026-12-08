import { useEffect, useRef, useState } from "react";
import { Box, Button, HStack, Input, Text } from "@chakra-ui/react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import axios from "axios";
import api from "../services/api";
import { useAuth } from "./AuthContext";

export type Point = { latitude: number; longitude: number };
export type RouteQuote = {
  distanceKm: number;
  durationSeconds: number;
  geometry: { type: "LineString"; coordinates: [number, number][] };
  estimatedFare: number;
};
type RouteChange = (start: string, end: string, distance: number | null, pickup?: Point,
                    dropoff?: Point, estimate?: number) => void;
const coordinate = (point: Point): L.LatLngTuple => [point.latitude, point.longitude];

export function PinMap({ pickup, dropoff, quote, onPoint, driver }: {
  pickup?: Point; dropoff?: Point; quote?: RouteQuote; onPoint?: (point: Point) => void; driver?: Point;
}) {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>();
  const overlays = useRef<L.LayerGroup>();
  const handler = useRef(onPoint);
  useEffect(() => { handler.current = onPoint; }, [onPoint]);
  useEffect(() => {
    if (!element.current) return;
    const instance = L.map(element.current).setView([6.9271, 79.8612], 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(instance);
    instance.on("click", ({ latlng }: L.LeafletMouseEvent) => handler.current?.({
      latitude: latlng.lat, longitude: latlng.wrap().lng,
    }));
    map.current = instance;
    overlays.current = L.layerGroup().addTo(instance);
    return () => { instance.remove(); map.current = undefined; overlays.current = undefined; };
  }, []);
  useEffect(() => {
    const layer = overlays.current;
    if (!layer) return;
    layer.clearLayers();
    if (pickup) L.circleMarker(coordinate(pickup), { color: "#319795", fillOpacity: 1 })
      .bindTooltip("Pickup", { permanent: true }).addTo(layer);
    if (dropoff) L.circleMarker(coordinate(dropoff), { color: "#3182ce", fillOpacity: 1 })
      .bindTooltip("Drop-off", { permanent: true }).addTo(layer);
    if (driver) {
      L.circleMarker(coordinate(driver), { color: "#3182ce", fillOpacity: 1 })
        .bindTooltip("Driver", { permanent: true }).addTo(layer);
      if (pickup) map.current?.fitBounds([coordinate(driver), coordinate(pickup)], { padding: [20, 20], maxZoom: 16 });
      else map.current?.setView(coordinate(driver), 15);
    }
    if (quote) {
      const line = L.polyline(quote.geometry.coordinates.map(([lng, lat]) => [lat, lng])).addTo(layer);
      map.current?.fitBounds(line.getBounds(), { padding: [20, 20] });
    }
  }, [pickup, dropoff, quote, driver]);
  return <Box ref={element} aria-label={driver ? "Driver tracking map" : "Pickup and drop-off map"} h={driver ? "250px" : "400px"} zIndex={0} />;
}

export default function RouteMap({ onLocationChange }: { onLocationChange: RouteChange }) {
  const { user } = useAuth();
  const customer = user?.role === "CUSTOMER";
  const [manual, setManual] = useState(false);
  const [selection, setSelection] = useState<"pickup" | "dropoff">("pickup");
  const [pickup, setPickup] = useState<Point>();
  const [dropoff, setDropoff] = useState<Point>();
  const [quote, setQuote] = useState<RouteQuote>();
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [distance, setDistance] = useState("");
  const [manualLat, setManualLat] = useState("");
  const [manualLng, setManualLng] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setQuote(undefined); setMessage("");
    if (manual || !pickup || !dropoff || !customer) return;
    const request = new AbortController();
    setMessage("Calculating driving route…");
    api.post<RouteQuote>("/customer/route-quote", { pickup, dropoff }, { signal: request.signal })
      .then(({ data }) => { setQuote(data); setMessage(""); })
      .catch(error => {
        if (request.signal.aborted) return;
        const detail = axios.isAxiosError(error) ? error.response?.data : undefined;
        setMessage(typeof detail === "string" && detail ? detail : "Routing is unavailable. You can enter distance manually.");
      });
    return () => request.abort();
  }, [pickup, dropoff, customer, manual]);

  useEffect(() => {
    const name = (point: Point) => `${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}`;
    const manualPoint = manualLat && manualLng && Math.abs(Number(manualLat)) <= 90
      && Number(manualLng) > -180 && Number(manualLng) <= 180
      ? { latitude: Number(manualLat), longitude: Number(manualLng) } : undefined;
    const validManualPoint = (!manualLat && !manualLng) || manualPoint;
    onLocationChange(start.trim() || (!manual && pickup ? name(pickup) : ""),
      end.trim() || (!manual && dropoff ? name(dropoff) : ""),
      manual ? (validManualPoint ? Number(distance) || null : null) : quote?.distanceKm ?? null,
      manual ? manualPoint : pickup, manual ? undefined : dropoff, manual ? undefined : quote?.estimatedFare);
  }, [start, end, distance, manual, manualLat, manualLng, pickup, dropoff, quote, onLocationChange]);

  const onPoint = (point: Point) => {
    setQuote(undefined);
    if (selection === "pickup") { setPickup(point); setSelection("dropoff"); }
    else setDropoff(point);
  };
  const input = { bg: "white", border: "1px solid", borderColor: "blue.300", color: "black" };

  return <Box backgroundColor="gray.100" p={4} borderRadius="md">
    <Box display="flex" gap={2} marginBottom={4}>
      <Input {...input} aria-label="Start Location" placeholder="Pickup name" value={start} onChange={e => setStart(e.target.value)} />
      <Input {...input} aria-label="End Location" placeholder="Drop-off name" value={end} onChange={e => setEnd(e.target.value)} />
    </Box>
    {manual ? <>
    <Input {...input} aria-label="Distance (km)" placeholder="Distance (km)" type="number"
      min="0" value={distance} onChange={e => setDistance(e.target.value)} />
    <Input {...input} aria-label="Pickup latitude" placeholder="Pickup latitude (optional)" type="number"
      value={manualLat} onChange={e => setManualLat(e.target.value)} />
    <Input {...input} aria-label="Pickup longitude" placeholder="Pickup longitude (optional)" type="number"
      value={manualLng} onChange={e => setManualLng(e.target.value)} />
    </> : <>
      <HStack mb={2}>
        <Button size="sm" colorScheme="teal" variant={selection === "pickup" ? "solid" : "outline"} onClick={() => setSelection("pickup")}>Set pickup</Button>
        <Button size="sm" colorScheme="teal" variant={selection === "dropoff" ? "solid" : "outline"} onClick={() => setSelection("dropoff")}>Set drop-off</Button>
      </HStack>
      <PinMap pickup={pickup} dropoff={dropoff} quote={quote} onPoint={onPoint} />
      {!customer && <Text>Sign in as a customer to calculate a route.</Text>}
      {message && <Text role="status">{message}</Text>}
      {quote && <Text fontWeight="bold" color="black">
        {quote.distanceKm.toFixed(2)} km · {Math.ceil(quote.durationSeconds / 60)} min · Estimated fare Rs. {quote.estimatedFare.toFixed(2)}
      </Text>}
    </>}
    <Button mt={2} size="sm" onClick={() => { setQuote(undefined); setManual(!manual); }}>
      {manual ? "Choose points on the map" : "Enter distance manually"}
    </Button>
  </Box>;
}
