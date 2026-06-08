const axios = require('axios');
const fs = require('fs');
const path = require('path');

const ELEVENLABS_API = 'https://api.elevenlabs.io/v1';
const VOICE_ID = process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL';

async function textToAudio(text) {
  const response = await axios.post(
    `${ELEVENLABS_API}/text-to-speech/${VOICE_ID}`,
    {
      text,
      model_id: 'eleven_multilingual_v2',
      language_code: 'pt',
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.8,
        style: 0.3,
        use_speaker_boost: true,
      },
    },
    {
      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY,
        'Content-Type': 'application/json',
      },
      params: {
        output_format: 'mp3_22050_32',
        optimize_streaming_latency: 2,
      },
      responseType: 'arraybuffer',
    }
  );

  const tmpDir = path.join(__dirname, '../../tmp');
  if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

  const fileName = `audio_${Date.now()}.mp3`;
  const filePath = path.join(tmpDir, fileName);
  fs.writeFileSync(filePath, Buffer.from(response.data));

  return { filePath, fileName };
}

module.exports = { textToAudio };
