const User = require('./User');
const OTP = require('./OTP');
const Event = require('./Event');
const Booking = require('./Booking');

Event.belongsTo(User, { as: 'creator', foreignKey: 'createdBy' });
Booking.belongsTo(User, { as: 'user', foreignKey: 'userId' });
Booking.belongsTo(Event, { as: 'event', foreignKey: 'eventId' });

module.exports = { User, OTP, Event, Booking };
