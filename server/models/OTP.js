const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

module.exports = sequelize.define('OTP', {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    email: { type: DataTypes.STRING(255), allowNull: false },
    otp: { type: DataTypes.STRING(6), allowNull: false },
    action: {
        type: DataTypes.ENUM('account_verification', 'event_booking'),
        allowNull: false
    },
    expiresAt: { type: DataTypes.DATE, allowNull: false }
}, { tableName: 'otps' });
