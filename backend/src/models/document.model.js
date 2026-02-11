const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Document = sequelize.define('Document', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    inscriptionId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'inscriptions',
            key: 'id'
        }
    },
    typeDocument: {
        type: DataTypes.ENUM('cin', 'bac', 'releve', 'photo', 'autre'),
        allowNull: false
    },
    nomFichier: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    cheminFichier: {
        type: DataTypes.STRING(500),
        allowNull: false
    },
    tailleFichier: {
        type: DataTypes.INTEGER // en bytes
    },
    statut: {
        type: DataTypes.ENUM('en_attente', 'valide', 'invalide'),
        defaultValue: 'en_attente'
    },
    remarques: {
        type: DataTypes.TEXT
    },
    dateValidation: {
        type: DataTypes.DATE
    },
    validePar: {
        type: DataTypes.INTEGER,
        references: {
            model: 'users',
            key: 'id'
        }
    }
}, {
    tableName: 'documents',
    timestamps: true
});

module.exports = Document;