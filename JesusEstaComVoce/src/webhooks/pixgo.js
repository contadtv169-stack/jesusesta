const crypto = require('crypto');
const { sendTextMessage } = require('../services/whatsapp');

function verifyPixgoSignature(req) {
  const timestamp = req.headers['x-webhook-timestamp'];
  const signature = req.headers['x-webhook-signature'];
  const payload = req.rawBody || JSON.stringify(req.body);

  const signaturePayload = timestamp + '.' + payload;
  const expected = crypto
    .createHmac('sha256', process.env.PIXGO_WEBHOOK_SECRET)
    .update(signaturePayload)
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(expected, 'hex'),
    Buffer.from(signature, 'hex')
  );
}

async function handlePixgoWebhook(req, res) {
  const data = req.body;

  if (!data || !data.event) {
    return res.status(400).json({ error: 'Invalid payload' });
  }

  switch (data.event) {
    case 'payment.completed':
      const paymentId = data.data.payment_id;
      const amountNet = data.data.amounts.net;
      const customerName = data.data.customer?.name || 'Cliente';

      console.log(`[PixGo] Pagamento confirmado: ${paymentId} - R$ ${amountNet}`);

      const externalId = data.data.external_id;
      const phoneMatch = externalId?.match(/jesus_(\d+)/);
      if (phoneMatch) {
        const phone = phoneMatch[1];
        await sendTextMessage(phone,
          `✅ Pagamento confirmado! Deus te abencoe, ${customerName}!\n\nVoce recebera suas imagens sagradas em instantes.\n\nQue a paz do Senhor Jesus esteja sempre com voce e sua familia. 🙏`,
          null
        );
      }
      break;

    case 'payment.expired':
      console.log(`[PixGo] Pagamento expirado: ${data.data.payment_id}`);
      break;
  }

  res.status(200).json({ received: true });
}

module.exports = { handlePixgoWebhook };
