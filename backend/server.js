const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const getDatabase = require('./config/database');
const taskRoutes = require('./routes/tasks');

dotenv.config();
const app = express();
const allowedOrigins = new Set(['http://localhost:5173', process.env.CLIENT_URL].filter(Boolean));

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  }
}));
app.use(express.json());

// On Vercel each invocation may start before a database connection exists.
app.use(async (req, res, next) => {
  try {
      getDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

app.use('/api/tasks', taskRoutes);
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ message: 'Invalid JSON body' });
  }
  console.error(error);
  return res.status(500).json({ message: 'Internal server error' });
});

if (!process.env.VERCEL) {
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`API listening on port ${port}`));
}

module.exports = app;
