const { google } = require('googleapis');
const { google: googleConfig } = require('../config/env');

const HEADERS = ['id', 'name', 'price', 'qty', 'total', 'date', 'timestamp'];

function getSheetsClient() {
  const auth = new google.auth.JWT({
    email: googleConfig.serviceAccountEmail,
    key: googleConfig.privateKey,
    scopes: ['https://www.googleapis.com/auth/spreadsheets']
  });

  return google.sheets({ version: 'v4', auth });
}

function mapRowToTransaction(row = []) {
  return {
    id: String(row[0] || ''),
    name: String(row[1] || ''),
    price: Number(row[2] || 0),
    qty: Number(row[3] || 0),
    total: Number(row[4] || 0),
    date: String(row[5] || ''),
    timestamp: String(row[6] || '')
  };
}

function mapTransactionToRow(tx) {
  return [tx.id, tx.name, tx.price, tx.qty, tx.total, tx.date, tx.timestamp];
}

function validateTransaction(payload) {
  const errors = [];
  if (!payload.id) errors.push('id is required');
  if (!payload.name) errors.push('name is required');
  if (!Number.isFinite(Number(payload.price))) errors.push('price must be a number');
  if (!Number.isInteger(Number(payload.qty)) || Number(payload.qty) <= 0) errors.push('qty must be a positive integer');

  if (errors.length) {
    const error = new Error(errors.join(', '));
    error.status = 400;
    throw error;
  }
}

async function ensureHeaderRow(sheets) {
  const range = `${googleConfig.sheetName}!A1:G1`;
  const current = await sheets.spreadsheets.values.get({
    spreadsheetId: googleConfig.spreadsheetId,
    range
  });

  if (!current.data.values?.length) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: googleConfig.spreadsheetId,
      range,
      valueInputOption: 'RAW',
      requestBody: { values: [HEADERS] }
    });
  }
}

async function listTransactions() {
  const sheets = getSheetsClient();
  await ensureHeaderRow(sheets);

  const range = `${googleConfig.sheetName}!A2:G`;
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: googleConfig.spreadsheetId,
    range
  });

  const rows = res.data.values || [];
  return rows.map(mapRowToTransaction).filter((tx) => tx.id && tx.name);
}

async function createTransaction(payload) {
  validateTransaction(payload);

  const tx = {
    id: String(payload.id),
    name: String(payload.name),
    price: Number(payload.price),
    qty: Number(payload.qty),
    total: Number(payload.total ?? Number(payload.price) * Number(payload.qty)),
    date: payload.date || new Date().toISOString().slice(0, 10),
    timestamp: payload.timestamp || new Date().toISOString()
  };

  const sheets = getSheetsClient();
  await ensureHeaderRow(sheets);

  await sheets.spreadsheets.values.append({
    spreadsheetId: googleConfig.spreadsheetId,
    range: `${googleConfig.sheetName}!A:G`,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [mapTransactionToRow(tx)] }
  });

  return tx;
}

async function updateTransaction(index, payload) {
  validateTransaction(payload);

  const tx = {
    id: String(payload.id),
    name: String(payload.name),
    price: Number(payload.price),
    qty: Number(payload.qty),
    total: Number(payload.total ?? Number(payload.price) * Number(payload.qty)),
    date: String(payload.date || ''),
    timestamp: String(payload.timestamp || '')
  };

  const rowNumber = Number(index) + 2;
  const sheets = getSheetsClient();
  await sheets.spreadsheets.values.update({
    spreadsheetId: googleConfig.spreadsheetId,
    range: `${googleConfig.sheetName}!A${rowNumber}:G${rowNumber}`,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [mapTransactionToRow(tx)] }
  });

  return tx;
}

async function deleteTransaction(index) {
  const rowNumber = Number(index) + 2;
  const sheets = getSheetsClient();

  const sheetMeta = await sheets.spreadsheets.get({
    spreadsheetId: googleConfig.spreadsheetId
  });

  const targetSheet = (sheetMeta.data.sheets || []).find(
    (sheet) => sheet.properties?.title === googleConfig.sheetName
  );

  if (!targetSheet) {
    const error = new Error(`Sheet ${googleConfig.sheetName} not found`);
    error.status = 404;
    throw error;
  }

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: googleConfig.spreadsheetId,
    requestBody: {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId: targetSheet.properties.sheetId,
              dimension: 'ROWS',
              startIndex: rowNumber - 1,
              endIndex: rowNumber
            }
          }
        }
      ]
    }
  });
}

module.exports = {
  listTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction
};
