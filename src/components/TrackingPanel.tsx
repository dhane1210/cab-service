import { useEffect, useState } from "react";
import { Box, Button, Text } from "@chakra-ui/react";
import { GoogleMap, Marker, useJsApiLoader } from "@react-google-maps/api";
import axios from "axios";
import api from "../services/api";
import { mapsKey, Point } from "./GoogleMaps";

type Location = Point & { recordedAt: string; straightLineDistanceToPickupMeters: number | null };
type Booking = { bookingId: number; pickupLatitude?: number | null; pickupLongitude?: number | null };

function TrackingMap({ location, booking }: { location: Location; booking: Booking }) {
  const { isLoaded } = useJsApiLoader({ googleMapsApiKey: mapsKey });
  if (!isLoaded) return null;
  const driver = { lat: location.latitude, lng: location.longitude };
  return <GoogleMap mapContainerStyle={{ width: "100%", height: "250px" }} center={driver} zoom={15}>
    <Marker position={driver} label="Driver" />
    {booking.pickupLatitude != null && booking.pickupLongitude != null &&
      <Marker position={{ lat: booking.pickupLatitude, lng: booking.pickupLongitude }} label="Pickup" />}
  </GoogleMap>;
}

export default function TrackingPanel({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const [location, setLocation] = useState<Location>();
  const [message, setMessage] = useState("Loading location…");
  useEffect(() => {
    const request = new AbortController();
    let timer: number;
    const poll = async () => {
      try {
        const { data } = await api.get<Location>(`/customer/bookings/${booking.bookingId}/location`, { signal: request.signal });
        setLocation(data); setMessage("");
      } catch (error) {
        if (request.signal.aborted) return;
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        if (status === 409 || status === 403 || status === 401) {
          setLocation(undefined); setMessage("Location sharing has ended."); return;
        }
        setMessage(status === 404 ? "Waiting for the driver's first location." : "Location temporarily unavailable.");
      }
      if (!request.signal.aborted) timer = window.setTimeout(poll, 5000);
    };
    void poll();
    return () => { request.abort(); clearTimeout(timer); };
  }, [booking.bookingId]);
  return <Box p={4} borderWidth="1px" borderRadius="lg">
    <Button size="sm" colorScheme="teal" onClick={onClose}>Close tracking</Button>
    {message && <Text>{message}</Text>}
    {location && <>
      <Text>{location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}</Text>
      <Text>Last updated {new Date(location.recordedAt).toLocaleTimeString()}
        {Date.now() - Date.parse(location.recordedAt) > 15000 ? " (stale)" : ""}</Text>
      {location.straightLineDistanceToPickupMeters != null &&
        <Text>Straight-line distance to pickup: {Math.round(location.straightLineDistanceToPickupMeters)} m</Text>}
      {mapsKey && <TrackingMap location={location} booking={booking} />}
    </>}
  </Box>;
}
