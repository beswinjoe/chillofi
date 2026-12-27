const icons = {
  play: '  <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />\n',
  pause:
    '  <rect x="14" y="3" width="5" height="18" rx="1" />\n  <rect x="5" y="3" width="5" height="18" rx="1" />\n',
  "skip-back":
    '  <path d="M17.971 4.285A2 2 0 0 1 21 6v12a2 2 0 0 1-3.029 1.715l-9.997-5.998a2 2 0 0 1-.003-3.432z" />\n  <path d="M3 20V4" />\n',
  "skip-forward":
    '  <path d="M21 4v16" />\n  <path d="M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z" />\n',
  "volume-2":
    '  <path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" />\n  <path d="M16 9a5 5 0 0 1 0 6" />\n  <path d="M19.364 18.364a9 9 0 0 0 0-12.728" />\n',
  "volume-x":
    '  <path d="M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z" />\n  <path d="m16.5 14.5 5-5" />\n  <path d="m16.5 9.5 5 5" />\n',
  maximize:
    '  <path d="M8 3H5a2 2 0 0 0-2 2v3" />\n  <path d="M21 8V5a2 2 0 0 0-2-2h-3" />\n  <path d="M3 16v3a2 2 0 0 0 2 2h3" />\n  <path d="M16 21h3a2 2 0 0 0 2-2v-3" />\n',
  minimize:
    '  <path d="M8 3v3a2 2 0 0 1-2 2H3" />\n  <path d="M21 8h-3a2 2 0 0 1-2-2V3" />\n  <path d="M3 16h3a2 2 0 0 1 2 2v3" />\n  <path d="M16 21v-3a2 2 0 0 1 2-2h3" />\n',
};
const $ = (s) => document.querySelector(s);
const tracks = [
  ["Rainy Forest", "tad4.mp3", "TAD"],
  ["First Snow", "hol1.mp3", "HoliznaCC0"],
  ["A Cup of Tea", "tad0.mp3", "TAD"],
  ["Windows Down", "hol11.mp3", "HoliznaCC0"],
  ["Rain on Glass", "rain.mp3"],
  ["Cue", "tad1.mp3", "TAD"],
  ["Cat Caffe", "tad3.mp3", "TAD"],
  ["Evening Window", "evening.mp3"],
  ["After Midnight", "sleep.mp3"],
  ["Sea Glass", "sea.mp3"],
  ["Laundry on the Wire", "hol3.mp3", "HoliznaCC0"],
  ["Everything You Ever Dreamed", "hol5.mp3", "HoliznaCC0"],
  ["Countryside", "tad5.mp3", "TAD"],
  ["Last Connection", "connection.mp3"],
  ["Bartender", "tad2.mp3", "TAD"],
  ["Keeping Cool", "hol7.mp3", "HoliznaCC0"],
  ["Morning Rain", "tad8.mp3", "TAD"],
  ["Paper Stars", "stars.mp3"],
  ["Apricot Sky", "apricot.mp3"],
  ["2 Hour Delay", "hol13.mp3", "HoliznaCC0"],
  ["Snow Drift", "hol9.mp3", "HoliznaCC0"],
  ["Florist", "tad7.mp3", "TAD"],
  ["Side Streets", "streets.mp3"],
  ["Oceanside", "tad6.mp3", "TAD"],
  ["First Light", "light.mp3"],
];
let currentTrack = tracks[0],
  nextTrack;
let player = $("audio"),
  queued = new Audio();
const seek = $("#seek"),
  level = $("#volume"),
  reduced = matchMedia("(prefers-reduced-motion: reduce)");
let index = 0,
  idleTimer,
  previousVolume = 80;
function icon(id, name, label) {
  const btn = $(id);
  btn.innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[name] + "</svg>";
  if (label) {
    btn.title = label;
    btn.setAttribute("aria-label", label);
  }
}
function wake() {
  clearTimeout(idleTimer);
  document.body.classList.remove("idle");
  if (!player.paused && !reduced.matches)
    idleTimer = setTimeout(() => {
      if (!$("main:hover, button:focus-visible, input:focus-visible"))
        document.body.classList.add("idle");
    }, 5200);
}
for (const ev of [
  "pointermove",
  "pointerdown",
  "keydown",
  "focusin",
  "touchstart",
])
  window.addEventListener(ev, wake, { passive: true });
function status() {
  document.body.classList.toggle("playing", !player.paused);
  if (player.paused) icon("#play", "play", "Play");
  else icon("#play", "pause", "Pause");
  wake();
}
function play() {
  player.play().catch((e) => {
    if (e.name !== "AbortError")
      $("h1").textContent = "Couldn't play • tap to retry";
  });
}
let blending = false;
function prepare() {
  for (const [n, url] of library) {
    if (Math.abs(n - index) > 3) {
      if (url) URL.revokeObjectURL(url);
      library.delete(n);
    }
  }
  warm(index + 1);
  warm(index + 2);
  nextTrack = recording(index + 1);
  if ((index + 1) % 2 && !library.get(index + 1))
    nextTrack = recording(index + 2);
  queued.preload = "auto";
  queued.src = nextTrack[1];
}
function mix() {
  const v = +level.value / 100;
  const fraction =
    blending && !queued.paused && queued.currentTime > 0
      ? Math.max(
          0,
          Math.min(1, 1 - (player.duration - player.currentTime) / 1.5),
        )
      : 0;
  player.muted = queued.muted = !v;
  player.volume = v * Math.cos((fraction * Math.PI) / 2);
  queued.volume = v * Math.sin((fraction * Math.PI) / 2);
}
function cancelBlend() {
  if (!blending) return;
  blending = false;
  queued.pause();
  queued.currentTime = 0;
  mix();
}
function choose(n) {
  const advance = n === index + 1;
  if (!advance) cancelBlend();
  player.pause();
  if (advance) {
    [player, queued] = [queued, player];
    blending = false;
  }
  if (advance && n % 2 && !nextTrack[1].startsWith("blob:")) n++;
  if (!advance && n % 2 && !library.get(n)) n--;
  index = n;
  currentTrack = advance ? nextTrack : recording(n);
  const [title, file, artist = "Chillofi"] = currentTrack;
  $("#artist").textContent = artist;
  if (!reduced.matches)
    $(".info").animate(
      [
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 480 },
    );
  if (!advance) player.src = file;
  prepare();
  mix();
  $("h1").textContent = title;
  status();
  play();
}
$("#prev").onclick = () => choose(index - 1);
$("#next").onclick = () => choose(index + 1);
$("#play").onclick = () => {
  if (player.ended) choose(index + 1);
  else if (player.paused) play();
  else player.pause();
};
function bindAudio(deck) {
  deck.onplaying = () => {
    if (deck !== player) return;

    $("h1").textContent = currentTrack[0];
    status();
  };
  deck.onpause = deck.onplay = () => {
    if (deck !== player) return;
    if (deck.paused && !deck.ended) cancelBlend();
    status();
  };
  deck.onended = () => {
    if (deck !== player) return;
    choose(index + 1);
  };
  deck.ontimeupdate = deck.onloadedmetadata = () => {
    if (deck !== player) return;
    progress();
    if (
      !blending &&
      !deck.paused &&
      !deck.seeking &&
      deck.duration - deck.currentTime <= 1.5 &&
      queued.readyState >= 2
    ) {
      blending = true;
      queued.play().catch(() => {
        if (deck === player) cancelBlend();
      });
    }
  };
}
bindAudio(player);
bindAudio(queued);
prepare();
setInterval(() => {
  if (blending) mix();
}, 32);
const fmt = (s) =>
  Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
function progress() {
  if (!Number.isFinite(player.duration)) return;
  seek.max = player.duration;
  seek.value = player.currentTime;
  seek.style.setProperty(
    "--fill",
    (player.currentTime / player.duration) * 100 + "%",
  );
  $("time").textContent =
    fmt(player.currentTime) + " / " + fmt(player.duration);
}

seek.oninput = () => {
  cancelBlend();
  player.currentTime = +seek.value;
  progress();
};
level.oninput = () => {
  const v = +level.value;
  if (v) previousVolume = v;
  mix();
  level.style.setProperty("--fill", v + "%");
  icon("#mute", v ? "volume-2" : "volume-x", v ? "Mute" : "Unmute");
};
$("#mute").onclick = () => {
  level.value = +level.value ? 0 : previousVolume;
  level.oninput();
};
$("#full").hidden = !document.fullscreenEnabled;
if (!document.fullscreenEnabled) $("#full").style.display = "none";
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
document.onfullscreenchange = () =>
  document.fullscreenElement
    ? icon("#full", "minimize", "Exit full screen")
    : icon("#full", "maximize", "Full screen");
document.onkeydown = (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches("input")) return;
  if (
    e.code === "Space" &&
    !(e.target.matches("button:focus-visible") && e.target.id !== "play")
  ) {
    e.preventDefault();
    $("#play").click();
  }
  if (e.key === "ArrowRight") $("#next").click();
  if (e.key === "ArrowLeft") $("#prev").click();
  if (e.code === "KeyM") $("#mute").click();
};
document.addEventListener(
  "pointerdown",
  (e) => {
    if (document.body.classList.contains("idle")) {
      e.preventDefault();
      e.stopPropagation();
      wake();
    }
  },
  true,
);
icon("#prev", "skip-back");
icon("#next", "skip-forward");
document.onfullscreenchange();
level.oninput();
status();
