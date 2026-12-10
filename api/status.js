// Sagt der App, ob ein Zugangscode nötig ist, ob die gute Stimme aktiv ist und ob die Spracherkennung über ElevenLabs läuft.
export default function handler(req, res) {
  const azure = Boolean(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION);
  res.status(200).json({ code: Boolean(process.env.APP_CODE), stimme: azure || Boolean(process.env.ELEVENLABS_API_KEY), stt: Boolean(process.env.ELEVENLABS_API_KEY), bereit: /^sk-ant-\S+$/.test((process.env.ANTHROPIC_API_KEY || "").trim()) });
}
