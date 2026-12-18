require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./src/app');

const PORT = process.env.PORT || 3001;

async function iniciar() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Conectado a MongoDB');

  app.listen(PORT, () => {
    console.log(`Servidor en http://localhost:${PORT}`);
  });
}

iniciar().catch((error) => {
  console.error('Error al iniciar el servidor:', error);
  process.exit(1);
});