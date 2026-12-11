-- One user cannot hold two active bookings at the same local date and time,
-- even on different machines. Cancelled bookings are deleted, so they never
-- occupy this index.
CREATE UNIQUE INDEX "Booking_userId_date_start_key" ON "Booking"("userId", "date", "start");
