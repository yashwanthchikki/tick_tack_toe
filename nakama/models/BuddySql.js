const { DataTypes } = require('sequelize');
const sequelize = require('../config/sqlite');

const Buddy = sequelize.define('Buddy', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    requesterId: {
        type: DataTypes.UUID,
        allowNull: false
    },
    recipientId: {
        type: DataTypes.UUID,
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('pending', 'accepted'),
        defaultValue: 'pending'
    }
});

module.exports = Buddy;
