import api from "./api";

export interface BookingRequest {
  driverId: number;
  startLocation: string;
  endLocation: string;
  distance: number;
  pickupLatitude?: number;
  pickupLongitude?: number;
  dropoffLatitude?: number;
  dropoffLongitude?: number;
}

export const createBooking = (booking: BookingRequest) => api.post("/customer/add-booking", booking);
