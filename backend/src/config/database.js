const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  'gestion_inscriptions_estsb', // nom de la base
  'root',                      // user
  '',                          // password
  {
    host: 'localhost',
    dialect: 'mysql',
    logging: false
  }
);

sequelize.authenticate()
  .then(() => console.log('✅ MySQL connecté via Sequelize'))
  .catch(err => console.error('❌ Erreur MySQL :', err));

module.exports = sequelize;
