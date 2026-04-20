import { bookingStore } from "@/lib/data";

export async function GET() {
  const bookings = await bookingStore.findAll();
  return Response.json(bookings);
}
