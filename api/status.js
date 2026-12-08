// Sagt der App, ob ein Zugangscode nötig ist und ob die besondere Stimme aktiv ist.
export default function handler(req, res) {
  res.status(200).json({ code: Boolean(process.env.APP_CODE), stimme: Boolean(process.env.ELEVENLABS_API_KEY), bereit: Boolean(process.env.ANTHROPIC_API_KEY) });
}
