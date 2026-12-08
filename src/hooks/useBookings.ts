import { useCallback, useState } from "react";
import api from "../services/api";
import { useAuth } from "../components/AuthContext";

interface Booking {
  bookingId: number;
  startLocation: string;
  endLocation: string;
  distance: number;
  fare: number | null;
  status: string;
  customer?: { username: string };
  pickupLatitude?: number;
  pickupLongitude?: number;
}

export default function useBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const { user } = useAuth();
  const customerId = user?.role === "CUSTOMER" ? user.id : undefined;
  const fetchBookings = useCallback(async () => {
    if (!customerId) return;
    const { data } = await api.get<Booking[]>(`/customer/view-bookings/${customerId}`);
    setBookings(data);
  }, [customerId]);
  const fetchAllBookings = useCallback(async () => {
    const { data } = await api.get<Booking[]>("/admin/all-bookings");
    setBookings(data);
  }, []);
  const acceptBooking = async (id: number) => {
    await api.put(`/admin/accept-booking/${id}`);
    await fetchAllBookings();
  };
  const handleDelete = async (id: number) => {
    await api.delete(`/customer/delete-booking/${id}`);
  };

  return { bookings, fetchBookings, fetchAllBookings, acceptBooking, handleDelete };
}
