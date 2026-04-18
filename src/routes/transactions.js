const express = require('express');
const {
  listTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction
} = require('../services/googleSheetsService');

const router = express.Router();

router.get('/', async (_req, res, next) => {
  try {
    const data = await listTransactions();
    res.json(data);
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const data = await createTransaction(req.body);
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
});

router.put('/:index', async (req, res, next) => {
  try {
    const data = await updateTransaction(req.params.index, req.body);
    res.json(data);
  } catch (error) {
    next(error);
  }
});

router.delete('/:index', async (req, res, next) => {
  try {
    await deleteTransaction(req.params.index);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
