const path = require('path');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { port } = require('./src/config/env');
const transactionsRouter = require('./src/routes/transactions');

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'smart-pos-api' });
});

app.use('/api/transactions', transactionsRouter);
app.use(express.static(path.join(__dirname, 'public')));

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  res.status(status).json({
    message: err.message || 'Internal server error',
    status
  });
});

app.listen(port, () => {
  console.log(`Smart POS server is running on http://localhost:${port}`);
});
