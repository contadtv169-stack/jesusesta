require('dotenv').config();
const express = require('express');
const { handleIncomingMessage } = require('./handlers/messageHandler');
const { verifyWebhook, handleWebhook } = require('./webhooks/whatsapp');
const { handlePixgoWebhook } = require('./webhooks/pixgo');
const { startHealthCheck } = require('./services/healthCheck');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/webhook/whatsapp', verifyWebhook);
app.post('/webhook/whatsapp', handleWebhook);
app.post('/webhook/pixgo', handlePixgoWebhook);
app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

app.listen(PORT, () => {
  console.log(`Jesus esta com voce - Rodando na porta ${PORT}`);
  startHealthCheck();
});
