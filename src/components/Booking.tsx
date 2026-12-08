import RegisterPopup from "./RegisterPopup";
import React, { useState } from "react";
import {
  Box,
  Text,
  VStack,
  HStack,
  Button,
  Badge,
  Divider,
  Alert,
  AlertIcon,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  useToast,
} from "@chakra-ui/react";
import { useAuth } from "./AuthContext"; // Import useAuth
import LoginPopup from "./LoginPopup"; // Import LoginPopup

interface BookingProps {
  selectedDriver: number | null;
  startLocation: string | null;
  endLocation: string | null;
  distance: number | null;
  estimatedFare?: number;
  status: "Pending" | "Confirmed";
  onBook: () => Promise<void>; // Update onBook to return a Promise
}

const Booking: React.FC<BookingProps> = ({
  selectedDriver,
  startLocation,
  endLocation,
  distance,
  status,
  estimatedFare,
  onBook,
}) => {
  const { isOpen, onOpen, onClose } = useDisclosure(); // For the confirmation popup
  const { isOpen: isLoginOpen, onOpen: onLoginOpen, onClose: onLoginClose } = useDisclosure(); // For the login popup
  const toast = useToast(); // For displaying toast messages
  const { user } = useAuth(); // Get the current user from AuthContext

  const [submitting, setSubmitting] = useState(false);
  const { isOpen: isRegisterOpen, onOpen: openRegister, onClose: closeRegister } = useDisclosure();
  const confirmBooking = async () => {
    setSubmitting(true);
    try {
      await onBook();
      onClose();
    } catch {
      // The booking form displays the error.
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookingClick = () => {
    if (!user) {
      onLoginOpen();
      return;
    }
    const error = user.role !== "CUSTOMER" ? "Sign in as a customer to request a ride."
      : !startLocation?.trim() || !endLocation?.trim() ? "Choose a pickup and drop-off."
      : distance == null || !Number.isFinite(distance) || distance <= 0 ? "Wait for a driving route or enter a valid distance."
      : selectedDriver == null ? "Choose an available driver."
      : null;
    if (error) {
      toast({ title: error, status: "warning" });
      return;
    }
    onOpen();
  };

  return (
    <Box maxW="600px" mx="auto" p="6" borderWidth="1px" borderRadius="lg" boxShadow="lg" bg="white">
      <Alert status="info" mb="4" borderRadius="md">
        <AlertIcon />
        Your final bill is calculated after the trip.
      </Alert>

      <HStack justifyContent="space-between" mb="4">
        <Text fontSize="xl" fontWeight="bold" color="teal.600">
          Booking Details
        </Text>
        <Badge colorScheme={status === "Confirmed" ? "green" : "yellow"} fontSize="md">
          {status}
        </Badge>
      </HStack>

      <VStack spacing={3} align="stretch">
        <Text fontSize="md">
          <b>Selected Driver:</b> {selectedDriver !== null ? `Driver #${selectedDriver}` : "None"}
        </Text>
        <Text fontSize="md">
          <b>Start Location:</b> {startLocation || "Not set"}
        </Text>
        <Text fontSize="md">
          <b>End Location:</b> {endLocation || "Not set"}
        </Text>
        <Text fontSize="md">
          <b>Distance:</b> {distance ? `${distance} km` : "Not calculated"}
        </Text>
      </VStack>

      <Divider my="4" />

      <Box>
        <Text><b>Fare:</b> {estimatedFare == null ? "Calculated after finalization" : `Estimated Rs. ${estimatedFare.toFixed(2)}`}</Text>
        <Button colorScheme="teal" mt={4} onClick={handleBookingClick}>
          Request Booking
        </Button>
      </Box>

      {/* Confirmation Popup */}
      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Confirm Booking</ModalHeader>
          <ModalBody>
            <Text>
              <b>Selected Driver:</b> {selectedDriver !== null ? `Driver #${selectedDriver}` : "None"}
            </Text>
            <Text>
              <b>Start Location:</b> {startLocation || "Not set"}
            </Text>
            <Text>
              <b>End Location:</b> {endLocation || "Not set"}
            </Text>
            <Text>
              <b>Distance:</b> {distance ? `${distance} km` : "Not calculated"}
            </Text>
            <Text>
              <b>Fare:</b> {estimatedFare == null ? "Calculated after finalization" : `Estimated Rs. ${estimatedFare.toFixed(2)}`}
            </Text>
          </ModalBody>
          <ModalFooter>
            <Button colorScheme="teal" mr={3} onClick={confirmBooking} isLoading={submitting}>
              Make Booking
            </Button>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Login Popup */}
      <LoginPopup isOpen={isLoginOpen} onClose={onLoginClose}
        onOpenRegister={() => { onLoginClose(); openRegister(); }} />
      <RegisterPopup isOpen={isRegisterOpen} onClose={closeRegister} />
    </Box>
  );
};

export default Booking;
