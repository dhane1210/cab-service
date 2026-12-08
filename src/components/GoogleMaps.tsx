import { useEffect, useState } from "react";
import { GoogleMap, DirectionsRenderer, useJsApiLoader } from "@react-google-maps/api";
import { Box, Input, Text, Spinner, Button } from "@chakra-ui/react";

export const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? "";
export type Point = { latitude: number; longitude: number };
type RouteChange = (start: string, end: string, distance: number | null, point?: Point) => void;

function RouteMap({ start, end, onResult, onError }: {
  start: string; end: string;
  onResult: (distance: number, point: Point) => void; onError: () => void;
}) {
  const { isLoaded, loadError } = useJsApiLoader({ googleMapsApiKey: mapsKey });
  const [route, setRoute] = useState<google.maps.DirectionsResult>();
  useEffect(() => { if (loadError) onError(); }, [loadError, onError]);
  useEffect(() => {
    setRoute(undefined);
    if (!isLoaded || !start.trim() || !end.trim()) return;
    let current = true;
    const timer = window.setTimeout(() => {
      new google.maps.DirectionsService().route({ origin: start, destination: end,
        travelMode: google.maps.TravelMode.DRIVING }).then(result => {
        if (!current) return;
        const leg = result.routes[0]?.legs[0];
        if (!leg?.distance) { onError(); return; }
        setRoute(result);
        onResult(leg.distance.value / 1000, { latitude: leg.start_location.lat(), longitude: leg.start_location.lng() });
      }).catch(() => { if (current) onError(); });
    }, 600);
    return () => { current = false; clearTimeout(timer); };
  }, [isLoaded, start, end, onResult, onError]);
  if (!isLoaded) return <Spinner />;
  return <GoogleMap mapContainerStyle={{ width: "100%", height: "400px" }}
    center={{ lat: 6.8649, lng: 79.8997 }} zoom={10}>
    {route && <DirectionsRenderer directions={route} />}
  </GoogleMap>;
}

export default function GoogleMaps({ onLocationChange }: { onLocationChange: RouteChange }) {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [distance, setDistance] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [manual, setManual] = useState(!mapsKey);
  const routeResult = useState(() => (km: number, point: Point) => {
    setDistance(String(km)); setLat(String(point.latitude)); setLng(String(point.longitude));
  })[0];
  const routeError = useState(() => () => setManual(true))[0];
  useEffect(() => {
    const valid = !lat && !lng || !!lat && !!lng && Number(lat) >= -90 && Number(lat) <= 90
      && Number(lng) > -180 && Number(lng) <= 180;
    onLocationChange(start, end, valid && Number(distance) > 0 ? Number(distance) : null,
      valid && lat && lng ? { latitude: Number(lat), longitude: Number(lng) } : undefined);
  }, [start, end, distance, lat, lng, onLocationChange]);
  const input = { bg: "white", border: "1px solid", borderColor: "blue.300", color: "black" };
  const resetRoute = () => { if (!manual) { setDistance(""); setLat(""); setLng(""); } };
  return <Box backgroundColor="gray.100" p={4} borderRadius="md">
    <Box display="flex" gap={2} marginBottom={4}>
      <Input {...input} aria-label="Start Location" placeholder="Start Location" value={start}
        onChange={e => { resetRoute(); setStart(e.target.value); }} />
      <Input {...input} aria-label="End Location" placeholder="End Location" value={end}
        onChange={e => { resetRoute(); setEnd(e.target.value); }} />
    </Box>
    {manual ? <>
      <Input {...input} aria-label="Distance (km)" placeholder="Distance (km)" type="number" value={distance} onChange={e => setDistance(e.target.value)} />
      <Input {...input} aria-label="Pickup latitude" placeholder="Pickup latitude (optional)" type="number" value={lat} onChange={e => setLat(e.target.value)} />
      <Input {...input} aria-label="Pickup longitude" placeholder="Pickup longitude (optional)" type="number" value={lng} onChange={e => setLng(e.target.value)} />
    </> : <>
      {distance && <Text mb={4} fontWeight="bold" color="black">Distance: {distance} km</Text>}
      <RouteMap start={start} end={end} onResult={routeResult} onError={routeError} />
      <Button size="sm" onClick={() => setManual(true)}>Enter distance manually</Button>
    </>}
  </Box>;
}
