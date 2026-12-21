const { Op, Transaction } = require('sequelize');
const sequelize = require('../config/database');
const { Booking, Event, OTP, User } = require('../models');
const { sendBookingEmail, sendOTPEmail } = require('../utils/email');

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();
const otpExpiry = () => new Date(Date.now() + 5 * 60 * 1000);
const fail = (status, message) => {
    const error = new Error(message);
    error.status = status;
    throw error;
};

const bookingResponse = (booking) => {
    const data = booking.get({ plain: true });
    const event = data.event;
    const user = data.user;
    delete data.event;
    delete data.user;

    return {
        ...data,
        _id: data.id,
        id: undefined,
        amount: Number(data.amount),
        userId: user ? { _id: user.id, name: user.name, email: user.email } : data.userId,
        eventId: event ? {
            ...event,
            _id: event.id,
            id: undefined,
            totalSeats: Number(event.totalSeats),
            availableSeats: Number(event.availableSeats),
            ticketPrice: Number(event.ticketPrice)
        } : null
    };
};

exports.sendBookingOTP = async (req, res) => {
    try {
        const otp = generateOTP();
        await OTP.destroy({ where: { email: req.user.email, action: 'event_booking' } });
        await OTP.create({
            email: req.user.email,
            otp,
            action: 'event_booking',
            expiresAt: otpExpiry()
        });
        await sendOTPEmail(req.user.email, otp, 'event_booking');
        res.json({ message: 'OTP sent successfully' });
    } catch (error) {
        console.error('Booking OTP request failed:', error);
        res.status(500).json({
            message: error.code === 'EMAIL_CONFIGURATION_ERROR' || error.code === 'EMAIL_DELIVERY_ERROR'
                ? 'OTP email could not be sent. Check the email settings in server/.env.'
                : 'Error sending OTP'
        });
    }
};

exports.bookEvent = async (req, res) => {
    try {
        const { eventId, otp } = req.body;
        const booking = await sequelize.transaction(async (transaction) => {
            const validOTP = await OTP.findOne({
                where: {
                    email: req.user.email,
                    otp,
                    action: 'event_booking',
                    expiresAt: { [Op.gt]: new Date() }
                },
                transaction,
                lock: transaction.LOCK.UPDATE
            });
            if (!validOTP) fail(400, 'Invalid or expired OTP for booking');

            const event = await Event.findByPk(eventId, {
                transaction,
                lock: transaction.LOCK.UPDATE
            });
            if (!event) fail(404, 'Event not found');
            if (event.availableSeats <= 0) fail(400, 'No seats available');

            const existingBooking = await Booking.findOne({
                where: {
                    userId: req.user.id,
                    eventId,
                    status: { [Op.ne]: 'cancelled' }
                },
                transaction
            });
            if (existingBooking) fail(400, 'Already booked or pending');

            const createdBooking = await Booking.create({
                userId: req.user.id,
                eventId,
                status: 'pending',
                paymentStatus: 'not_paid',
                amount: event.ticketPrice
            }, { transaction });

            await validOTP.destroy({ transaction });
            return createdBooking;
        });

        res.status(201).json({
            message: 'Booking request submitted',
            booking: bookingResponse(booking)
        });
    } catch (error) {
        res.status(error.status || 500).json({
            message: error.status ? error.message : 'Server Error',
            ...(error.status ? {} : { error: error.message })
        });
    }
};

exports.confirmBooking = async (req, res) => {
    try {
        const confirmedBooking = await sequelize.transaction(async (transaction) => {
            const booking = await Booking.findByPk(req.params.id, {
                transaction,
                lock: Transaction.LOCK.UPDATE
            });
            if (!booking) fail(404, 'Booking not found');
            if (booking.status === 'confirmed') fail(400, 'Booking is already confirmed');

            const event = booking.eventId === null ? null : await Event.findByPk(booking.eventId, {
                transaction,
                lock: Transaction.LOCK.UPDATE
            });
            if (!event) fail(404, 'Event not found');
            if (event.availableSeats <= 0) {
                fail(400, 'No seats available to confirm this booking');
            }

            const { paymentStatus } = req.body;
            if (paymentStatus !== undefined) booking.paymentStatus = paymentStatus;
            booking.status = 'confirmed';
            await booking.save({ transaction });

            event.availableSeats -= 1;
            await event.save({ transaction });

            const user = await User.findByPk(booking.userId, { transaction });
            return { booking, user, event };
        });

        let emailWarning;
        try {
            await sendBookingEmail(
                confirmedBooking.user.email,
                confirmedBooking.user.name,
                confirmedBooking.event.title
            );
        } catch (error) {
            console.error('Booking confirmation email failed:', error);
            emailWarning = 'Booking confirmed, but the confirmation email could not be sent.';
        }
        confirmedBooking.booking.setDataValue('event', confirmedBooking.event);
        confirmedBooking.booking.setDataValue('user', confirmedBooking.user);
        res.json({
            message: 'Booking confirmed successfully',
            booking: bookingResponse(confirmedBooking.booking),
            ...(emailWarning ? { emailWarning } : {})
        });
    } catch (error) {
        res.status(error.status || 500).json({
            message: error.status ? error.message : 'Server Error',
            ...(error.status ? {} : { error: error.message })
        });
    }
};

exports.getMyBookings = async (req, res) => {
    try {
        const where = req.user.role === 'admin' ? {} : { userId: req.user.id };
        const include = [
            { model: Event, as: 'event' }
        ];
        if (req.user.role === 'admin') {
            include.push({ model: User, as: 'user', attributes: ['id', 'name', 'email'] });
        }
        const bookings = await Booking.findAll({
            where,
            include,
            order: [['createdAt', 'DESC']]
        });
        res.json(bookings.map(bookingResponse));
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.cancelBooking = async (req, res) => {
    try {
        await sequelize.transaction(async (transaction) => {
            const booking = await Booking.findByPk(req.params.id, {
                transaction,
                lock: Transaction.LOCK.UPDATE
            });
            if (!booking) fail(404, 'Booking not found');
            if (String(booking.userId) !== String(req.user.id) && req.user.role !== 'admin') {
                fail(403, 'Not authorized');
            }
            if (booking.status === 'cancelled') fail(400, 'Already cancelled');

            const wasConfirmed = booking.status === 'confirmed';
            booking.status = 'cancelled';
            await booking.save({ transaction });

            if (wasConfirmed && booking.eventId !== null) {
                const event = await Event.findByPk(booking.eventId, {
                    transaction,
                    lock: Transaction.LOCK.UPDATE
                });
                if (event) {
                    event.availableSeats += 1;
                    await event.save({ transaction });
                }
            }
        });

        res.json({ message: 'Booking cancelled successfully' });
    } catch (error) {
        res.status(error.status || 500).json({
            message: error.status ? error.message : 'Server Error',
            ...(error.status ? {} : { error: error.message })
        });
    }
};
