import { useEffect, useState } from "react";
import { Box, Button, Heading, Text, VStack } from "@chakra-ui/react";
import axios from "axios";
import api from "../services/api";
import { useAuth } from "./AuthContext";

type Trip = { bookingId: number; startLocation: string; endLocation: string;
  status: "ACCEPTED" | "VERIFIED"; customer: { customerId: number } };

export default function DriverDashboard() {
  const driverId = useAuth().user?.driverId;
  const [trip, setTrip] = useState<Trip>();
  const [sharingTrip, setSharingTrip] = useState<number>();
  const [message, setMessage] = useState("");
  const tripId = trip?.bookingId;
  const sharing = tripId !== undefined && sharingTrip === tripId;
  useEffect(() => {
    if (!driverId) return;
    const controller = new AbortController();
    let timer: number;
    const refresh = async () => {
      try {
        const { data } = await api.get<Trip>(`/driver/view-assigned-trip/${driverId}`, { signal: controller.signal });
        setTrip(data);
      } catch (error) {
        if (controller.signal.aborted) return;
        setTrip(undefined); setSharingTrip(undefined);
        setMessage(axios.isAxiosError(error) && error.response?.status === 404
          ? "No active trip." : "Could not load your trip.");
      }
      if (!controller.signal.aborted) timer = window.setTimeout(refresh, 5000);
    };
    void refresh();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [driverId]);
  useEffect(() => {
    if (!sharing || !tripId) return;
    const controller = new AbortController();
    let sentAt = 0;
    if (!navigator.geolocation) { setMessage("Location is unavailable."); setSharingTrip(undefined); return; }
    const watch = navigator.geolocation.watchPosition(position => {
      if (controller.signal.aborted || Date.now() - sentAt < 5000) return;
      sentAt = Date.now();
      const { latitude, longitude } = position.coords;
      void api.put(`/driver/bookings/${tripId}/location`, {
        latitude, longitude, recordedAt: new Date(position.timestamp).toISOString(),
      }, { signal: controller.signal }).then(() => setMessage("Location shared.")).catch(() => {
        if (!controller.signal.aborted) { setMessage("Location update failed. Sharing stopped."); setSharingTrip(undefined); }
      });
    }, () => { setMessage("Location permission denied or unavailable."); setSharingTrip(undefined); });
    return () => { controller.abort(); navigator.geolocation.clearWatch(watch); };
  }, [sharing, tripId]);
  const verify = async () => {
    if (!trip) return;
    try {
      await api.post("/driver/verify-customer", null, { params: { driverId, customerId: trip.customer.customerId } });
      setTrip({ ...trip, status: "VERIFIED" }); setMessage("Customer verified.");
    } catch { setMessage("Could not verify the customer."); }
  };
  return <Box p={6} borderRadius="lg" boxShadow="lg" bg="white">
    <VStack align="stretch">
      <Heading size="lg" color="teal.700">Assigned Trip</Heading>
      {!driverId && <Text>No driver is linked to this account.</Text>}
      {trip && <>
        <Text>{trip.startLocation} → {trip.endLocation}</Text>
        {trip.status === "ACCEPTED" && <Button colorScheme="teal" onClick={verify}>Verify Customer</Button>}
        <Button colorScheme="teal" onClick={() => setSharingTrip(sharing ? undefined : tripId)}>
          {sharing ? "Stop Sharing Location" : "Start Sharing Location"}
        </Button>
      </>}
      {message && <Text role="status">{message}</Text>}
    </VStack>
  </Box>;
}
