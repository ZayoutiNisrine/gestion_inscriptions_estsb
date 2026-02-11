const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');
const path = require('path');

// Charger les variables d'environnement
dotenv.config();

// Importer les routes
const authRoutes = require('./src/routes/auth.routes');
const etudiantRoutes = require('./src/routes/etudiant.routes');
const adminRoutes = require('./src/routes/admin.routes');
const inscriptionRoutes = require('./src/routes/inscription.routes');

// Importer la configuration de la base de données
const sequelize = require('./src/config/database');

// Initialiser l'application Express
const app = express();

// Middleware
app.use(helmet()); // Sécurité HTTP
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5500',
    credentials: true
}));
app.use(morgan('dev')); // Logging
app.use(express.json()); // Parser JSON
app.use(express.urlencoded({ extended: true })); // Parser URL-encoded

// Servir les fichiers statiques (uploads)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes API
app.use('/api/auth', authRoutes);
app.use('/api/etudiant', etudiantRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/inscriptions', inscriptionRoutes);

// Route de test
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        message: 'Serveur ESTSB en fonctionnement',
        timestamp: new Date().toISOString()
    });
});

// Route pour documentation
app.get('/api', (req, res) => {
    res.json({
        name: 'API Gestion Inscriptions ESTSB',
        version: '1.0.0',
        endpoints: {
            auth: '/api/auth',
            etudiant: '/api/etudiant',
            admin: '/api/admin',
            inscriptions: '/api/inscriptions'
        }
    });
});

// Gestion des erreurs 404
app.use((req, res, next) => {
    res.status(404).json({
        success: false,
        message: 'Route non trouvée',
        path: req.originalUrl
    });
});

// Gestion des erreurs globales
app.use((err, req, res, next) => {
    console.error('Erreur serveur:', err.stack);
    
    const statusCode = err.statusCode || 500;
    const message = err.message || 'Erreur interne du serveur';
    
    res.status(statusCode).json({
        success: false,
        message: message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});
const sequelize = require('./src/config/database');

sequelize.sync({ alter: true })
  .then(() => console.log('✅ Tables synchronisées'))
  .catch(err => console.error(err));

// Port d'écoute
const PORT = process.env.PORT || 3000;

// Synchroniser la base de données et démarrer le serveur
sequelize.sync({ alter: true })
    .then(() => {
        console.log('Base de données synchronisée');
        
        app.listen(PORT, () => {
            console.log(`Serveur démarré sur le port ${PORT}`);
            console.log(`URL API: http://localhost:${PORT}/api`);
            console.log(`URL Documentation: http://localhost:${PORT}/api`);
        });
    })
    .catch(err => {
        console.error('Erreur de synchronisation de la base de données:', err);
    });

// Gestion de l'arrêt propre
process.on('SIGINT', () => {
    console.log('Arrêt du serveur...');
    process.exit(0);
});

module.exports = app;