const axios = require('axios');

const BASE_URL = 'https://graph.facebook.com/v18.0';
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;

async function sendTextMessage(to, text, contextMessageId = null) {
  const body = {
    messaging_product: 'whatsapp',
    to,
    type: 'text',
    text: { body: text },
  };

  if (contextMessageId) {
    body.context = { message_id: contextMessageId };
  }

  return axios.post(
    `${BASE_URL}/${PHONE_NUMBER_ID}/messages`,
    body,
    { headers: { Authorization: `Bearer ${ACCESS_TOKEN}`, 'Content-Type': 'application/json' } }
  );
}

async function sendAudioMessage(to, audioPath) {
  const FormData = require('form-data');
  const fs = require('fs');

  const formData = new FormData();
  formData.append('messaging_product', 'whatsapp');
  formData.append('to', to);
  formData.append('type', 'audio');
  formData.append('audio', fs.createReadStream(audioPath));

  return axios.post(
    `${BASE_URL}/${PHONE_NUMBER_ID}/messages`,
    formData,
    { headers: { Authorization: `Bearer ${ACCESS_TOKEN}`, ...formData.getHeaders() } }
  );
}

async function sendImageMessage(to, imageUrl, caption, contextMessageId = null) {
  const body = {
    messaging_product: 'whatsapp',
    to,
    type: 'image',
    image: { link: imageUrl, caption },
  };

  if (contextMessageId) {
    body.context = { message_id: contextMessageId };
  }

  return axios.post(
    `${BASE_URL}/${PHONE_NUMBER_ID}/messages`,
    body,
    { headers: { Authorization: `Bearer ${ACCESS_TOKEN}`, 'Content-Type': 'application/json' } }
  );
}

async function sendButtons(to, bodyText, buttons, contextMessageId = null) {
  const message = {
    messaging_product: 'whatsapp',
    to,
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: bodyText },
      action: {
        buttons: buttons.map((btn, i) => ({
          type: 'reply',
          reply: { id: btn.id || `btn_${i}`, title: btn.title },
        })),
      },
    },
  };

  if (contextMessageId) {
    message.context = { message_id: contextMessageId };
  }

  return axios.post(
    `${BASE_URL}/${PHONE_NUMBER_ID}/messages`,
    message,
    { headers: { Authorization: `Bearer ${ACCESS_TOKEN}`, 'Content-Type': 'application/json' } }
  );
}

async function markAsRead(messageId) {
  return axios.post(
    `${BASE_URL}/${PHONE_NUMBER_ID}/messages`,
    { messaging_product: 'whatsapp', status: 'read', message_id: messageId },
    { headers: { Authorization: `Bearer ${ACCESS_TOKEN}`, 'Content-Type': 'application/json' } }
  );
}

module.exports = { sendTextMessage, sendAudioMessage, sendImageMessage, sendButtons, markAsRead };
