import { useEffect, useRef, useState } from "react";
import { Alert, AlertIcon, Box, Button, HStack, Input, SimpleGrid, Text } from "@chakra-ui/react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import PlaceSearch from "./PlaceSearch";
import api, { apiMessage } from "../services/api";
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
    if (!driver && !quote) {
      if (pickup && dropoff) map.current?.fitBounds([coordinate(pickup), coordinate(dropoff)], { padding: [25, 25], maxZoom: 15 });
      else if (pickup || dropoff) map.current?.setView(coordinate((pickup ?? dropoff)!), 14);
      else map.current?.setView([6.9271, 79.8612], 12);
    }
    if (quote) {
      const line = L.polyline(quote.geometry.coordinates.map(([lng, lat]) => [lat, lng])).addTo(layer);
      map.current?.fitBounds(line.getBounds(), { padding: [20, 20] });
    }
  }, [pickup, dropoff, quote, driver]);
  return <Box ref={element} aria-label={driver ? "Driver tracking map" : "Pickup and drop-off map"} h={driver ? "250px" : { base: "280px", md: "400px" }} borderRadius="md" zIndex={0} />;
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
  const [routeError, setRouteError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    setQuote(undefined); setMessage(""); setRouteError(false);
    if (manual || !pickup || !dropoff || !customer) return;
    const request = new AbortController();
    setMessage("Calculating driving route…");
    api.post<RouteQuote>("/customer/route-quote", { pickup, dropoff }, { signal: request.signal })
      .then(({ data }) => { setQuote(data); setMessage(""); })
      .catch(error => {
        if (request.signal.aborted) return;
        setMessage(apiMessage(error, "Routing is unavailable. You can enter distance manually."));
        setRouteError(true);
      });
    return () => request.abort();
  }, [pickup, dropoff, customer, manual, retry]);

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

  const setPoint = (kind: "pickup" | "dropoff", point: Point, label?: string) => {
    setQuote(undefined);
    const name = label ?? `${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}`;
    if (kind === "pickup") { setPickup(point); setStart(name); setSelection("dropoff"); }
    else { setDropoff(point); setEnd(name); }
  };
  const reset = () => {
    setStart(""); setEnd(""); setPickup(undefined); setDropoff(undefined);
    setQuote(undefined); setDistance(""); setManualLat(""); setManualLng("");
    setSelection("pickup"); setMessage(""); setRouteError(false);
  };
  const input = { bg: "white", border: "1px solid", borderColor: "blue.300", color: "black" };

  return <Box backgroundColor="gray.100" p={4} borderRadius="md">
    <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3} mb={3}>
      <PlaceSearch label="Pickup" value={start} manual={manual} selected={!!pickup}
        onChange={value => { setStart(value); setPickup(undefined); setQuote(undefined); setSelection("pickup"); }}
        onSelect={result => setPoint("pickup", result, result.label)} />
      <PlaceSearch label="Drop-off" value={end} manual={manual} selected={!!dropoff}
        onChange={value => { setEnd(value); setDropoff(undefined); setQuote(undefined); setSelection("dropoff"); }}
        onSelect={result => setPoint("dropoff", result, result.label)} />
    </SimpleGrid>
    {manual ? <>
    <Input {...input} aria-label="Distance (km)" placeholder="Distance (km)" type="number"
      min="0" value={distance} onChange={e => setDistance(e.target.value)} />
    <Input {...input} aria-label="Pickup latitude" placeholder="Pickup latitude (optional)" type="number"
      value={manualLat} onChange={e => setManualLat(e.target.value)} />
    <Input {...input} aria-label="Pickup longitude" placeholder="Pickup longitude (optional)" type="number"
      value={manualLng} onChange={e => setManualLng(e.target.value)} />
    </> : <>
      <HStack mb={2} flexWrap="wrap">
        <Button size="sm" colorScheme="teal" variant={selection === "pickup" ? "solid" : "outline"} onClick={() => setSelection("pickup")}>Set pickup</Button>
        <Button size="sm" colorScheme="teal" variant={selection === "dropoff" ? "solid" : "outline"} onClick={() => setSelection("dropoff")}>Set drop-off</Button>
        <Button size="sm" variant="outline" onClick={reset}>Reset route</Button>
      </HStack>
      <Text fontSize="sm" color="gray.700" mb={2}>Search above or click the map to set {selection === "pickup" ? "your pickup" : "your drop-off"}.</Text>
      <PinMap pickup={pickup} dropoff={dropoff} quote={quote} onPoint={point => setPoint(selection, point)} />
      {!customer && <Text>Sign in as a customer to calculate a route.</Text>}
      {message && <Alert status={routeError ? "error" : "info"} mt={3} borderRadius="md">
        <AlertIcon /><Text flex="1">{message}</Text>
        {routeError && <Button size="sm" onClick={() => setRetry(value => value + 1)}>Retry route</Button>}
      </Alert>}
      {quote && <SimpleGrid columns={3} spacing={2} mt={3} bg="white" p={3} borderRadius="md" role="status">
        <Box><Text fontSize="xs" color="gray.600">Road distance</Text><Text fontWeight="bold">{quote.distanceKm.toFixed(2)} km</Text></Box>
        <Box><Text fontSize="xs" color="gray.600">Drive time</Text><Text fontWeight="bold">{Math.ceil(quote.durationSeconds / 60)} min</Text></Box>
        <Box><Text fontSize="xs" color="gray.600">Estimated fare</Text><Text fontWeight="bold">Rs. {quote.estimatedFare.toFixed(2)}</Text></Box>
      </SimpleGrid>}
    </>}
    {manual && <Button mt={2} mr={2} size="sm" variant="outline" onClick={reset}>Reset route</Button>}
    <Button mt={2} size="sm" onClick={() => { setQuote(undefined); setManual(!manual); }}>
      {manual ? "Choose points on the map" : "Enter distance manually"}
    </Button>
  </Box>;
}
