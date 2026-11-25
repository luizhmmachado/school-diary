const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const classRoutes = require('./routes/classes');
const eventRoutes = require('./routes/events');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/events', eventRoutes);

app.get('/api/config.js', (req, res) => {
  const googleClientId = process.env.GOOGLE_CLIENT_ID || '';
  const configScript = `window.ENV = Object.freeze(${JSON.stringify({
    API_URL: '/api',
    GOOGLE_CLIENT_ID: googleClientId,
  })});`;

  res
    .type('application/javascript')
    .set('Cache-Control', 'no-store')
    .send(configScript);
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

module.exports = app;
