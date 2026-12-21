const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

module.exports = sequelize.define('Event', {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING(255), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
    date: { type: DataTypes.DATE, allowNull: false },
    location: { type: DataTypes.STRING(255), allowNull: false },
    category: { type: DataTypes.STRING(100), allowNull: false },
    totalSeats: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    availableSeats: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    image: { type: DataTypes.TEXT, allowNull: true },
    ticketPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    createdBy: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'SET NULL'
    }
}, { tableName: 'events' });
