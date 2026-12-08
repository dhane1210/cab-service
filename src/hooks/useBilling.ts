import { useState, useCallback } from "react";
import api from "../services/api";

interface Bill {
  bookingId: number;
  baseFare: number;
  waitingTimeCharge: number;
  taxes: number;
  discount: number;
  totalAmount: number;
}

const useBilling = () => {
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBillByBookingId = useCallback(async (bookingId: number) => {
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem("token"); // Get the JWT token from local storage
      const response = await api.get(`/admin/bill/${bookingId}`, {
        headers: {
          Authorization: `Bearer ${token}`, // Include the token in the request
        },
      });
      return response.data;
    } catch (error) {
      setError("Failed to fetch bill.");
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    fetchBillByBookingId,
    loading,
    error,
  };
};

export default useBilling;