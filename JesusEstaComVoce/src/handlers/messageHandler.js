const { generateResponse } = require('../services/groq');
const { textToAudio } = require('../services/elevenlabs');
const { createPayment } = require('../services/pixgo');
const { sendTextMessage, sendAudioMessage, sendButtons, sendImageMessage, markAsRead } = require('../services/whatsapp');
const fs = require('fs');

const userHistory = {};
const pendingPayments = {};

const PRODUCT_IMAGE_PACK = {
  name: 'Pack Imagens Sagradas IA',
  price: 19.90,
  description: '30 imagens de Jesus Cristo geradas por IA',
  image_url: 'https://placehold.co/600x400/FFD700/000000?text=Imagens+Sagradas+IA',
};

async function handleIncomingMessage(payload) {
  const entry = payload.entry?.[0];
  const change = entry?.changes?.[0];
  const message = change?.value?.messages?.[0];
  const contact = change?.value?.contacts?.[0];

  if (!message || !contact) return;

  const from = contact.wa_id;
  const messageId = message.id;
  const messageType = message.type;

  await markAsRead(messageId);

  if (!userHistory[from]) userHistory[from] = [];

  if (messageType === 'text') {
    await processTextMessage(from, message.text.body, messageId);
  } else if (messageType === 'button') {
    await processButtonMessage(from, message.button.payload, messageId);
  }
}

async function processTextMessage(from, text, messageId) {
  const lowerText = text.toLowerCase().trim();

  userHistory[from].push({ role: 'user', content: text });

  if (lowerText.includes('salm') || lowerText.includes('cura') || lowerText.includes('casa')) {
    await handleSalmos(from, messageId);
    return;
  }

  if (lowerText.includes('imagem') || lowerText.includes('pack') || lowerText.includes('comprar') || lowerText.includes('pagar')) {
    await handleVendaImagens(from, messageId);
    return;
  }

  if (lowerText.includes('salmo') && lowerText.includes('91')) {
    await sendTextMessage(from, '🙏 Salmo 91 - Protecao Divina\n\n"Aquele que habita no esconderijo do Altimo, a sombra do Onipotente descansara. Direi do Senhor: Ele e o meu refugio, a minha fortaleza, o meu Deus, em quem confio."\n\nQue este salmo proteja sua casa e familia. Amem.', messageId);
    const audio = await textToAudio('Salmo 91. Aquele que habita no esconderijo do Altimo, a sombra do Onipotente descansara.');
    await sendAudioMessage(from, audio.filePath);
    cleanupAudio(audio.filePath);
    return;
  }

  if (lowerText.includes('salmo') && lowerText.includes('23')) {
    await sendTextMessage(from, '🙏 Salmo 23 - O Senhor e Meu Pastor\n\n"O Senhor e meu pastor, nada me faltara. Deita-me em verdes pastos, guia-me mansamente as aguas tranquilas."\n\nQue a paz do Senhor preencha seu lar.', messageId);
    const audio = await textToAudio('Salmo 23. O Senhor e meu pastor, nada me faltara.');
    await sendAudioMessage(from, audio.filePath);
    cleanupAudio(audio.filePath);
    return;
  }

  const aiResponse = await generateResponse(text, userHistory[from]);
  userHistory[from].push({ role: 'assistant', content: aiResponse });

  await sendTextMessage(from, aiResponse, messageId);

  const audio = await textToAudio(aiResponse);
  await sendAudioMessage(from, audio.filePath);
  cleanupAudio(audio.filePath);

  await sendButtons(from, 'Deseja algo mais, meu filho(a)?', [
    { id: 'btn_salmos', title: '📖 Salmos para Cura' },
    { id: 'btn_imagens', title: '🖼️ Pack de Imagens' },
    { id: 'btn_oracao', title: '🙙 Oracao Especial' },
  ]);
}

async function handleSalmos(from, messageId) {
  const salmos = [
    { num: 91, titulo: 'Protecao Divina', trecho: 'Aquele que habita no esconderijo do Altimo...' },
    { num: 23, titulo: 'O Senhor e Meu Pastor', trecho: 'O Senhor e meu pastor, nada me faltara...' },
    { num: 121, titulo: 'Socorro vem do Senhor', trecho: 'Elevo os meus olhos para os montes...' },
    { num: 4, titulo: 'Paz para Dormir', trecho: 'Em paz me deito e logo adormeco...' },
    { num: 127, titulo: 'Edificacao do Lar', trecho: 'Se o Senhor nao edificar a casa...' },
    { num: 30, titulo: 'Cura e Restauracao', trecho: 'Senhor, clamarei a ti...' },
    { num: 128, titulo: 'Bencao sobre a Familia', trecho: 'Feliz aquele que teme o Senhor...' },
  ];

  let msg = '🕊️ Salmos para Curar sua Casa:\n\n';
  salmos.forEach(s => { msg += `• Salmo ${s.num} - ${s.titulo}\n`; });
  msg += '\nDigite o numero do salmo que deseja ouvir.';

  await sendTextMessage(from, msg, messageId);

  const buttons = salmos.slice(0, 3).map(s => ({ id: `btn_salmo_${s.num}`, title: `Salmo ${s.num}` }));
  await sendButtons(from, 'Escolha um salmo:', buttons);
}

async function handleVendaImagens(from, messageId) {
  const product = PRODUCT_IMAGE_PACK;

  await sendImageMessage(from, product.image_url, `✨ ${product.name}\n\n${product.description}\nApenas R$ ${product.price.toFixed(2)}`, messageId);

  const payment = await createPayment({
    amount: product.price,
    description: product.name,
    customerName: from,
    customerEmail: `${from}@temp.local`,
    customerPhone: from,
    externalId: `jesus_${from}_${Date.now()}`,
  });

  pendingPayments[from] = payment;

  await sendTextMessage(from,
    `🙏 Pagamento via PIX criado!\n\nValor: R$ ${product.price.toFixed(2)}\nProduto: ${product.name}\n\nEscaneie o QR Code ou use o PIX Copia e Cola:\n\n${payment.qr_code}\n\nApos o pagamento, voce recebera as imagens aqui mesmo. Deus abencoe!`,
    messageId
  );

  await sendButtons(from, 'Posso ajudar com mais algo?', [
    { id: 'btn_salmos', title: '📖 Salmos' },
    { id: 'btn_status', title: '💳 Status Pagamento' },
  ]);
}

async function processButtonMessage(from, buttonId, messageId) {
  if (buttonId.startsWith('btn_salmo_')) {
    const num = buttonId.replace('btn_salmo_', '');
    const salmos = {
      '91': { titulo: 'Protecao Divina', texto: 'Aquele que habita no esconderijo do Altimo, a sombra do Onipotente descansara. Direi do Senhor: Ele e o meu refugio, a minha fortaleza, o meu Deus, em quem confio. Pois ele te livrara do laco do passarinheiro, e da peste perniciosa.' },
      '23': { titulo: 'O Senhor e Meu Pastor', texto: 'O Senhor e meu pastor, nada me faltara. Deita-me em verdes pastos, guia-me mansamente as aguas tranquilas. Refrigera a minha alma, guia-me pelas veredas da justica, por amor do seu nome.' },
      '121': { titulo: 'Socorro vem do Senhor', texto: 'Elevo os meus olhos para os montes: de onde me vem o socorro? O meu socorro vem do Senhor, que fez o ceu e a terra. Ele nao deixara que os teus resvalem; nao dormitara o teu guarda.' },
      '4': { titulo: 'Paz para Dormir', texto: 'Tremem e nao pequem; falai com o vosso coracao sobre a vossa cama, e calai-vos. Oferecei sacrificios de justica e confiai no Senhor. Em paz me deito e logo adormeco, pois so tu, Senhor, me fazes repousar seguro.' },
      '127': { titulo: 'Edificacao do Lar', texto: 'Se o Senhor nao edificar a casa, em vao trabalham os que a edificam. Se o Senhor nao guardar a cidade, em vao vigia a sentinela. Eis que os filhos sao heranca do Senhor, e o fruto do ventre seu galardao.' },
      '30': { titulo: 'Cura e Restauracao', texto: 'Eu te exaltarei, Senhor, porque tu me livraste, e nao fizeste com que meus inimigos se alegrassem sobre mim. Senhor meu Deus, clamei a ti, e tu me saraste. Senhor, fizeste subir a minha alma da sepultura.' },
      '128': { titulo: 'Bencao sobre a Familia', texto: 'Feliz aquele que teme o Senhor e anda nos seus caminhos! Pois comeras do trabalho das tuas maos, feliz seras, e te ira bem. Tua mulher sera como a videira frutifera, no interior da tua casa; os teus filhos como plantas de Oliveira, a roda da tua mesa.' },
    };

    const salmo = salmos[num];
    if (salmo) {
      await sendTextMessage(from, `🙏 Salmo ${num} - ${salmo.titulo}\n\n"${salmo.texto}"\n\nQue Deus abencoe sua casa, meu filho(a). Amem.`, messageId);
      const audio = await textToAudio(`Salmo ${num}. ${salmo.texto}`);
      await sendAudioMessage(from, audio.filePath);
      cleanupAudio(audio.filePath);
    }
  } else if (buttonId === 'btn_salmos') {
    await handleSalmos(from, messageId);
  } else if (buttonId === 'btn_imagens') {
    await handleVendaImagens(from, messageId);
  } else if (buttonId === 'btn_oracao') {
    const oracao = await generateResponse('Faca uma oracao especial de bencao para meu filho que esta falando com voce', userHistory[from] || []);
    await sendTextMessage(from, `🙙 ${oracao}`, messageId);
    const audio = await textToAudio(oracao);
    await sendAudioMessage(from, audio.filePath);
    cleanupAudio(audio.filePath);
  } else if (buttonId === 'btn_status') {
    const payment = pendingPayments[from];
    if (payment) {
      const { checkPaymentStatus } = require('../services/pixgo');
      const status = await checkPaymentStatus(payment.payment_id);
      if (status.status === 'completed') {
        await sendTextMessage(from, '✅ Pagamento confirmado! Deus abencoe! Suas imagens sagradas chegarao em breve. Que a paz do Senhor esteja com voce.', messageId);
      } else {
        await sendTextMessage(from, `⏳ Status: ${status.status}. Aguardando pagamento PIX. Deus te abencoe!`, messageId);
      }
    } else {
      await sendTextMessage(from, 'Nenhum pagamento pendente. Deseja adquirir o pack de imagens sagradas?', messageId);
    }
  }
}

function cleanupAudio(filePath) {
  setTimeout(() => {
    try { fs.unlinkSync(filePath); } catch (e) {}
  }, 60000);
}

module.exports = { handleIncomingMessage };
