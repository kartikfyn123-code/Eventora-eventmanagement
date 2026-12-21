const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

module.exports = sequelize.define('Booking', {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    userId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE'
    },
    eventId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'events', key: 'id' },
        onDelete: 'SET NULL'
    },
    status: {
        type: DataTypes.ENUM('confirmed', 'cancelled', 'pending'),
        allowNull: false,
        defaultValue: 'pending'
    },
    paymentStatus: {
        type: DataTypes.ENUM('paid', 'not_paid'),
        allowNull: false,
        defaultValue: 'not_paid'
    },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    bookedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, { tableName: 'bookings' });
