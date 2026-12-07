import {
  BookingExistsError,
  BookingValidationError,
  EventNotFoundError,
  SoldOutError,
} from "./errors.js";
import { UniqueConstraintError } from "sequelize";

export async function bookSeats(database, request) {
  const {
    eventId,
    attendeeId,
    seats,
    afterBookingCreated = async () => {},
  } = request;

  if (!Number.isInteger(seats) || seats <= 0) {
    throw new BookingValidationError();
  }

  return database.sequelize.transaction(async (transaction) => {
    const event = await database.Event.findByPk(eventId, { transaction });
    if (!event) {
      throw new EventNotFoundError();
    }

    if (event.availableSeats < seats) {
      throw new SoldOutError();
    }

    const existingBooking = await database.Booking.findOne({
      where: { eventId, attendeeId },
      transaction,
    });
    if (existingBooking) {
      throw new BookingExistsError();
    }

    event.availableSeats -= seats;
    await event.save({ transaction });

    let booking;
    try {
      booking = await database.Booking.create(
        { eventId, attendeeId, seats },
        { transaction },
      );
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new BookingExistsError();
      }
      throw error;
    }

    await afterBookingCreated({ booking, transaction });

    await database.BookingAudit.create(
      {
        bookingId: booking.id,
        eventId,
        attendeeId,
        seats,
        action: "created",
      },
      { transaction },
    );

    return {
      booking: booking.get({ plain: true }),
      event: event.get({ plain: true }),
    };
  });
}
