const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Etudiant = sequelize.define('Etudiant', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,
        references: {
            model: 'users',
            key: 'id'
        }
    },
    cne: {
        type: DataTypes.STRING(20),
        allowNull: false,
        unique: true,
        validate: {
            notEmpty: true
        }
    },
    cin: {
        type: DataTypes.STRING(20),
        allowNull: false,
        unique: true,
        validate: {
            notEmpty: true
        }
    },
    nom: {
        type: DataTypes.STRING(50),
        allowNull: false,
        validate: {
            notEmpty: true
        }
    },
    prenom: {
        type: DataTypes.STRING(50),
        allowNull: false,
        validate: {
            notEmpty: true
        }
    },
    dateNaissance: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    lieuNaissance: {
        type: DataTypes.STRING(100)
    },
    adresse: {
        type: DataTypes.TEXT
    },
    telephone: {
        type: DataTypes.STRING(20),
        validate: {
            is: /^[0-9]{10}$/
        }
    },
    genre: {
        type: DataTypes.ENUM('M', 'F'),
        defaultValue: 'M'
    },
    nationalite: {
        type: DataTypes.STRING(50),
        defaultValue: 'Marocaine'
    },
    situationFamiliale: {
        type: DataTypes.ENUM('célibataire', 'marié(e)', 'divorcé(e)', 'veuf(ve)'),
        defaultValue: 'célibataire'
    }
}, {
    tableName: 'etudiants',
    timestamps: true
});

module.exports = Etudiant;