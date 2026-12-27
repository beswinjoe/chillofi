// Render a seeded instrumental off the main thread. Only the next few mixes stay in memory.
function compose() {
  self.onmessage = ({ data: id }) => {
    let state = id.seed;
    const slot = id.n;
    const rand = () =>
      (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
    const pick = (a) => a[Math.floor(rand() * a.length)];
    const rate = 24000,
      beat = 60 / (67 + (state % 19)),
      length = Math.ceil(beat * 128 * rate);
    const mix = new Float32Array(length),
      tau = 2 * Math.PI;
    const key = pick([45, 46, 47, 48, 49, 50, 51, 52, 53]);
    const scale = [0, 2, 4, 5, 7, 9, 11];
    const pitch = (d) => key + 12 * Math.floor(d / 7) + scale[(d + 70) % 7];
    const progression = pick([
      [3, 2, 5, 4],
      [1, 4, 0, 5],
      [5, 3, 0, 4],
      [0, 2, 3, 1],
      [3, 4, 2, 5],
      [1, 2, 3, 5],
    ]);
    const swing = 0.05 + rand() * 0.09,
      bell = rand() * 0.85 + 0.18;
    const notes = new Map();
    function note(m, kind) {
      const code = m + kind * 128;
      if (notes.has(code)) return notes.get(code);
      const size = [3.4, 2.1, 2.8, 0.45, 0.24, 0.12][kind];
      const pcm = new Float32Array(Math.ceil(size * rate));
      const freq = 440 * 2 ** ((m - 69) / 12);
      let prev = 0;
      for (let i = 0; i < pcm.length; i++) {
        const t = i / rate,
          p = tau * freq * t,
          noise = rand() * 2 - 1;
        let v;
        if (kind === 3)
          v =
            Math.sin(tau * (48 * t + 2.1 * (1 - Math.exp(-48 * t)))) *
            Math.exp(-11 * t);
        else if (kind === 4)
          v = (0.56 * noise + 0.44 * Math.sin(1150 * t)) * Math.exp(-23 * t);
        else if (kind === 5) v = (noise - prev) * Math.exp(-49 * t);
        else if (kind === 1)
          v = (Math.sin(p) + 0.23 * Math.sin(2 * p)) * Math.exp(-2 * t);
        else
          v =
            (0.75 * Math.sin(p + bell * Math.sin(2 * p) * Math.exp(-6 * t)) +
              0.25 * Math.sin(p * 1.002)) *
            Math.exp(-(kind === 2 ? 2.1 : 1.42) * t);
        pcm[i] = v * Math.min(1, t * (kind < 3 ? 120 : 1900), (size - t) * 25);
        prev = noise;
      }
      notes.set(code, pcm);
      return pcm;
    }
    function put(b, m, k, g) {
      const buf = note(m, k),
        start = Math.round(b * beat * rate);
      for (let i = 0; i < buf.length && start + i < length; i++)
        mix[start + i] += buf[i] * g;
    }
    let motif = [];
    for (let bar = 0; bar < 32; bar++) {
      const b = bar * 4,
        d = progression[bar % 4];
      if (bar % 8 === 0)
        motif = Array.from({ length: 8 }, () => pick([0, 2, 4, 6, 7, 9]));
      const chord = [0, 2, 4, 6, 8];
      chord.forEach((v, i) => {
        let m = pitch(d + v);
        if (m < 55) m += 12;
        put(b + i * 0.027, m, 0, 0.096 - i * 0.009);
        if (bar % 4 !== 3) put(b + 2.5 + swing + i * 0.018, m, 0, 0.042);
      });
      put(b, pitch(d) - 12, 1, 0.25);
      put(b + 2 + swing, pitch(d + pick([0, 0, 4])) - 12, 1, 0.17);
      if (bar > 1 && bar < 31 && bar !== 16) {
        put(b, 0, 3, 0.41);
        put(b + pick([1.5 + swing, 2, 2.5 + swing]), 0, 3, 0.32);
        for (let j of [1, 3]) put(b + j + 0.025, 0, 4, 0.21);
        for (let j = 0; j < 8; j++)
          put(b + j / 2 + (j % 2 ? swing : 0), 0, 5, 0.044 + rand() * 0.036);
      }
      if (bar % 8 !== 7)
        for (let j = 0; j < 4; j++) {
          const m = pitch(d + motif[(bar % 2) * 4 + j]) + 12;
          if (rand() < 0.34) continue;
          const at = b + j + (rand() < 0.36 ? 0.5 + swing : 0);
          put(at, m, 2, 0.095);
          put(at + 0.75, m, 2, 0.025);
        }
    }
    const wav = new ArrayBuffer(44 + length * 2),
      v = new DataView(wav);
    function tag(at, str) {
      for (let i = 0; i < str.length; i++)
        v.setUint8(at + i, str.charCodeAt(i));
    }
    tag(0, "RIFF");
    v.setUint32(4, wav.byteLength - 8, true);
    tag(8, "WAVEfmt ");
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, rate, true);
    v.setUint32(28, rate * 2, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    tag(36, "data");
    v.setUint32(40, length * 2, true);
    const pcm = new Int16Array(wav, 44);
    for (let i = 0; i < length; i++) {
      if (i > 4096) mix[i] += 0.13 * mix[i - 4096];
      pcm[i] =
        30000 *
        Math.tanh(1.65 * mix[i]) *
        Math.min(1, (length - i) / rate, i / 300);
    }
    self.postMessage({ id: slot, wav }, [wav]);
  };
}
const library = new Map();
const seedOffset = crypto.getRandomValues(new Uint32Array(1))[0];
let composer;
function warm(n) {
  if (n % 2 === 0 || library.has(n)) return;
  try {
    if (!composer) {
      const url = URL.createObjectURL(
        new Blob(["(" + compose.toString() + ")()"], {
          type: "text/javascript",
        }),
      );
      composer = new Worker(url);
      URL.revokeObjectURL(url);
      composer.onmessage = ({ data: { id, wav } }) => {
        if (!library.has(id)) return;
        library.set(
          id,
          URL.createObjectURL(new Blob([wav], { type: "audio/wav" })),
        );
        if (
          id === index + 1 &&
          !blending &&
          (!isFinite(player.duration) ||
            player.duration - player.currentTime > 3)
        )
          prepare();
      };
    }
    library.set(n, null);
    composer.postMessage({ n, seed: seedFor(n) });
  } catch {
    /* The local recordings remain available without workers. */
  }
}
function seedFor(n) {
  return (seedOffset + Math.imul(Math.floor(n / 2), 2654435761)) >>> 0;
}
function recording(n) {
  const real =
    tracks[
      ((Math.floor(n / 2) % tracks.length) + tracks.length) % tracks.length
    ];
  if (!library.get(n)) return real;
  const id = seedFor(n);
  const titles = [
    "Cloud Drift",
    "Low Tide",
    "Pine Shadows",
    "Golden Hour",
    "After Rain",
    "Blue Hills",
    "Daybreak",
    "Slow Bloom",
    "Night Garden",
    "Wild Mint",
  ];
  return [
    titles[id % titles.length] + " · " + id.toString(36).toUpperCase(),
    library.get(n),
    "Chillofi • Generated",
  ];
}
