const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Filiere = sequelize.define('Filiere', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    code: {
        type: DataTypes.STRING(10),
        allowNull: false,
        unique: true,
        validate: {
            isIn: [['GI', 'GAE', 'GE', 'TM', 'ETDE', 'CGCF', 'BDAPA', 'CSTC', 'ISITW']]
        }
    },
    nom: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    description: {
        type: DataTypes.TEXT
    },
    duree: {
        type: DataTypes.INTEGER, // en années
        defaultValue: 2,
        validate: {
            min: 1,
            max: 5
        }
    },
    niveau: {
        type: DataTypes.ENUM('DUT', 'Bachelor', 'Autre'),
        defaultValue: 'DUT'
    },
    capacite: {
        type: DataTypes.INTEGER,
        defaultValue: 100,
        validate: {
            min: 10
        }
    },
    coutInscription: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 0.00,
        validate: {
            min: 0
        }
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
}, {
    tableName: 'filieres',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['code']
        },
        {
            fields: ['niveau']
        },
        {
            fields: ['isActive']
        }
    ]
});

module.exports = Filiere;