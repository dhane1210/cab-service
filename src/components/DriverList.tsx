import React, { useEffect, useState } from "react";
import { Box, Spinner, Heading, Text, VStack } from "@chakra-ui/react";
import api from "../services/api";
import { useAuth } from "./AuthContext";
import DriverCard from "./DriverCard";

interface Driver {
  driverId: number;
  name: string;
  licenseNumber: string;
  phone: string;
  isAvailable: boolean;
  carModel?: string;
  carLicenseNumber?: string;
}

interface DriverListProps {
  onDriverSelect?: (driverId: number | null) => void;
}

const DriverList: React.FC<DriverListProps> = ({ onDriverSelect }) => {
  const { user } = useAuth();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const customerId = user?.role === "CUSTOMER" ? user.id : undefined;
  const [selectedDriver, setSelectedDriver] = useState<number | null>(null);

  useEffect(() => {
    if (!customerId) return;
    const request = new AbortController();
    setLoading(true);
    setError("");
    api.get<Driver[]>("/customer/available-drivers", { signal: request.signal })
      .then(response => setDrivers(response.data))
      .catch(() => { if (!request.signal.aborted) setError("Could not load available drivers."); })
      .finally(() => { if (!request.signal.aborted) setLoading(false); });
    return () => request.abort();
  }, [customerId]);

  const handleSelectDriver = (driverId: number) => {
    const newSelection = driverId === selectedDriver ? null : driverId;
    setSelectedDriver(newSelection);

    if (onDriverSelect) {
      onDriverSelect(newSelection);
    }
  };

  if (!customerId) return <Text>Sign in as a customer to choose a driver.</Text>;
  if (loading)
    return (
      <Box display="flex" justifyContent="center" alignItems="center" h="100vh">
        <Spinner size="xl" />
      </Box>
    );

  if (error)
    return (
      <Box textAlign="center" mt="5">
        <Text fontSize="lg" color="red.500">{error}</Text>
      </Box>
    );

  return (
    <Box maxH="400px" overflowY="auto" sx={{ /* scrollbar styles */ }}>
      <VStack spacing={4} align="stretch">
        {!drivers.length && <Text>No drivers are currently available.</Text>}
        {drivers.map((driver) => (
          <DriverCard
            key={driver.driverId}
            driver={driver}
            isSelected={selectedDriver === driver.driverId}
            onSelect={handleSelectDriver}
          />
        ))}
      </VStack>
    </Box>
  );
};

export default DriverList;