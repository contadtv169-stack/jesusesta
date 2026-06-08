const axios = require('axios');

const PIXGO_API = 'https://pixgo.org/api/v1';
const API_KEY = process.env.PIXGO_API_KEY;

async function createPayment({ amount, description, customerName, customerEmail, customerPhone, externalId }) {
  const response = await axios.post(
    `${PIXGO_API}/payment/create`,
    {
      amount,
      description,
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone,
      external_id: externalId,
    },
    {
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': API_KEY,
      },
    }
  );

  return response.data.data;
}

async function checkPaymentStatus(paymentId) {
  const response = await axios.get(
    `${PIXGO_API}/payment/${paymentId}/status`,
    {
      headers: { 'X-API-Key': API_KEY },
    }
  );

  return response.data.data;
}

module.exports = { createPayment, checkPaymentStatus };
