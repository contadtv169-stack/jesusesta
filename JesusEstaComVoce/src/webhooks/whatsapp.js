const { handleIncomingMessage } = require('../handlers/messageHandler');

function verifyWebhook(req, res) {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    console.log('[WhatsApp] Webhook verificado com sucesso');
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
}

async function handleWebhook(req, res) {
  const payload = req.body;

  if (payload.object === 'whatsapp_business_account') {
    try {
      await handleIncomingMessage(payload);
      res.sendStatus(200);
    } catch (error) {
      console.error('[WhatsApp Webhook] Error:', error);
      res.sendStatus(500);
    }
  } else {
    res.sendStatus(404);
  }
}

module.exports = { verifyWebhook, handleWebhook };
