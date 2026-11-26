export function speakGreeting(text = 'Dalal ak djamm, tchi Malado'): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = synth.getVoices();
    const preferred =
      voices.find((v) => v.lang.toLowerCase().startsWith('fr') && /natural|google|aurelie|thomas|siri|amélie|amelie/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('fr')) ||
      voices[0];
    if (preferred) utter.voice = preferred;
    utter.lang = 'fr-FR';
    utter.rate = 0.88;
    utter.pitch = 0.96;
    utter.volume = 0.85;
    synth.speak(utter);
  } catch {
    // Graceful silent fallback on blocked audio contexts
  }
}
