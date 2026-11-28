// A soft three-note chime made with the Web Audio API, so there's no audio file to load.
//
// Browsers only allow sound after the user has interacted with the page once, so
// unlockAudio() is called on the first click/tap and the context is reused afterwards.

let ctx = null

function context() {
  const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
  if (!AudioCtx) return null
  if (!ctx) ctx = new AudioCtx()
  return ctx
}

export function unlockAudio() {
  const c = context()
  if (c && c.state === 'suspended') c.resume()
}

function tone(c, freq, start, length) {
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
  osc.connect(gain).connect(c.destination)
  osc.start(start)
  osc.stop(start + length + 0.05)
}

export function playChime() {
  const c = context()
  if (!c) return
  if (c.state === 'suspended') c.resume()
  const t = c.currentTime + 0.05
  // E5, G5, C6, played twice
  for (const offset of [0, 0.9]) {
    tone(c, 659.25, t + offset, 0.5)
    tone(c, 783.99, t + offset + 0.15, 0.5)
    tone(c, 1046.5, t + offset + 0.3, 0.7)
  }
}
