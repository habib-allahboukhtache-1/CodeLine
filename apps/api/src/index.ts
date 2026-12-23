import * as dotenv from 'dotenv';
dotenv.config({ path: '../../.env' });
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth';
import submissionsRoutes from './routes/submissions';

const app = express();
const port = process.env.PORT || 3001;

// Restrict CORS to known frontends; configure CORS_ORIGIN (comma separated) in production.
const allowedOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:3000,http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Routes
app.use('/auth', authRoutes);
app.use('/submissions', submissionsRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(port, () => {
  console.log(`API Server listening on port ${port}`);
});
