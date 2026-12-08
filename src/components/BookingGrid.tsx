import React, { useState, useCallback } from "react";
import {
  Grid,
  GridItem,
  Box,
  Heading,
  Button,
  useToast,
} from "@chakra-ui/react";
import Booking from "./Booking";
import RouteMap from "./RouteMap";
import { apiMessage } from "../services/api";
import DriverList from "./DriverList";
import { useAuth } from "./AuthContext"; // Import useAuth to get the logged-in customer
import { createBooking } from "../services/bookingService"; // Import booking functions

function BookingGrid() {
  const [selectedDriver, setSelectedDriver] = useState<number | null>(null);
  const [startLocation, setStartLocation] = useState<string | null>(null);
  const [endLocation, setEndLocation] = useState<string | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [pickup, setPickup] = useState<{ latitude: number; longitude: number }>();
  const [dropoff, setDropoff] = useState<{ latitude: number; longitude: number }>();
  const [estimate, setEstimate] = useState<number>();
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();
  const toast = useToast();

  const onLocationChange = useCallback((start: string, end: string, distance: number | null,
    point?: { latitude: number; longitude: number }, destination?: { latitude: number; longitude: number }, fare?: number) => {
    setStartLocation(start); setEndLocation(end); setDistance(distance); setPickup(point); setDropoff(destination); setEstimate(fare);
  }, []);

  const handleBooking = async () => {
    if (submitting) return;
    if (user?.role !== "CUSTOMER" || !selectedDriver || !startLocation?.trim() || !endLocation?.trim() ||
        distance == null || !Number.isFinite(distance) || distance <= 0) {
      toast({ title: "Sign in as a customer and complete the trip and driver selection.", status: "error" });
      throw new Error("Incomplete booking");
    }
    setSubmitting(true);
    try {
      await createBooking({ driverId: selectedDriver, startLocation, endLocation, distance,
        pickupLatitude: pickup?.latitude, pickupLongitude: pickup?.longitude, dropoffLatitude: dropoff?.latitude, dropoffLongitude: dropoff?.longitude });
      toast({ title: "Booking requested", status: "success" });
    } catch (error) {
      toast({ title: apiMessage(error, "Booking failed. Check your connection and try again."), status: "error" });
      throw error;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Grid
      templateColumns={{ base: "minmax(0, 1fr)", lg: "minmax(0, 2fr) minmax(0, 1fr)" }}
      templateAreas={{ base: '"route" "drivers" "summary"', lg: '"route drivers" "route summary"' }}
      w="full" maxW="1400px" alignItems="start"
      gap={4}
      padding={5}
      background="rgba(255, 255, 255, 0)"
      marginTop={24}
    >
      <GridItem area="summary" minW={0}>
        <Box
          borderRadius="md"
          boxShadow="lg"
          padding={4}
          bg="whiteAlpha.950"
        >
          <Heading as="h3" size="lg" mb="5" textAlign="center" color="teal.700">
            Booking Summary
          </Heading>
          <Booking
            selectedDriver={selectedDriver}
            startLocation={startLocation}
            endLocation={endLocation}
            distance={distance}
            estimatedFare={estimate}
            status={"Pending"}
            onBook={handleBooking} // Pass the booking handler
          />
        </Box>
      </GridItem>

      <GridItem area="drivers" minW={0}>
        <Box
          mx="auto"
          p="5"
          bg="whiteAlpha.950"
          borderRadius="lg"
        >
          <Heading as="h3" size="lg" mb="5" textAlign="center" color="teal.700">
            Select the Vehicle
          </Heading>
          <DriverList onDriverSelect={setSelectedDriver} />
        </Box>
      </GridItem>

      <GridItem area="route" minW={0}>
        <Box
          borderRadius="md"
          boxShadow="lg"
          padding={4}
          bg="whiteAlpha.950"
        >
          <Heading as="h3" size="lg" mb="5" textAlign="center" color="teal.700">
            Select the Destination
          </Heading>
          <RouteMap
            onLocationChange={onLocationChange}
          />
        </Box>
      </GridItem>
    </Grid>
  );
}

export default BookingGrid;