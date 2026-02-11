const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Inscription = sequelize.define('Inscription', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    etudiantId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'etudiants',
            key: 'id'
        }
    },
    filiereId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'filieres',
            key: 'id'
        }
    },
    anneeUniversitaire: {
        type: DataTypes.STRING(9),
        allowNull: false,
        validate: {
            is: /^\d{4}-\d{4}$/ // Format: 2024-2025
        }
    },
    typeInscription: {
        type: DataTypes.ENUM('nouveau', 'reinscription'),
        allowNull: false
    },
    statut: {
        type: DataTypes.ENUM('en_attente', 'accepte', 'refuse', 'annule'),
        defaultValue: 'en_attente'
    },
    dateInscription: {
        type: DataTypes.DATEONLY,
        defaultValue: DataTypes.NOW
    },
    montant: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 0.00
    },
    paiementEffectue: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    datePaiement: {
        type: DataTypes.DATEONLY
    },
    modePaiement: {
        type: DataTypes.ENUM('especes', 'cheque', 'virement', 'carte'),
        defaultValue: 'especes'
    },
    remarques: {
        type: DataTypes.TEXT
    },
    dateValidation: {
        type: DataTypes.DATE
    },
    validePar: {
        type: DataTypes.INTEGER, // ID de l'admin qui a validé
        references: {
            model: 'users',
            key: 'id'
        }
    }
}, {
    tableName: 'inscriptions',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['etudiantId', 'anneeUniversitaire']
        }
    ]
});

module.exports = Inscription;