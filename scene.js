const images = [...document.querySelectorAll("#scene img")];
let selectedScene = 3;
const movies = [...document.querySelectorAll("#scene video")];
function showMovie() {
  const names = ["Summer Arches", "Sunset Coast", "Rainy Lake", "Rainy Forest"];
  $("#change").title = "Next scene • " + names[(selectedScene + 1) % names.length];
  movies.forEach((movie, i) => {
    if (i !== selectedScene || reduced.matches || document.hidden) {
      movie.pause();
      movie.classList.remove("active");
      return;
    }
    if (!movie.src) movie.src = movie.dataset.src;
    movie.muted = true;
    movie
      .play()
      .then(() => {
        if (selectedScene === i && !movie.paused) movie.classList.add("active");
      })
      .catch(() => movie.classList.remove("active"));
  });
}
reduced.addEventListener("change", showMovie);
document.addEventListener("visibilitychange", showMovie);
showMovie();
$("#change").onclick = () => {
  selectedScene = (selectedScene + 1) % images.length;
  showMovie();
  restartSky();
  images.forEach((img, i) =>
    img.classList.toggle("active", i === selectedScene),
  );
};
const sky = $("#scene canvas");
const ctx = sky.getContext("2d");
function resizeSky() {
  const scale = Math.min(devicePixelRatio, 2);
  sky.width = innerWidth * scale;
  sky.height = innerHeight * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}
resizeSky();
addEventListener("resize", resizeSky);
const seeds = Array.from({ length: 85 }, () => [
  Math.random(),
  Math.random(),
  Math.random(),
]);
let frame;
function draw(ms) {
  const t = ms / 1000,
    w = innerWidth,
    h = innerHeight;
  ctx.clearRect(0, 0, w, h);
  if (reduced.matches || document.hidden || selectedScene === 3) return;
  const night = selectedScene === 2;
  const petals = selectedScene === 1;
  for (const [a, b, c] of seeds) {
    const phase = t * (0.6 + c) + a * 50;
    const x = night
      ? a * w + 24 * Math.sin(phase * 0.45)
      : ((a * w + t * (9 + 29 * c)) % (w + 60)) - 30;
    const y = night
      ? h * (0.67 + b * 0.34) + 19 * Math.cos(phase * 0.7)
      : ((b * h + t * (3 + 8 * c)) % (h + 60)) - 30 + 15 * Math.sin(phase);
    ctx.globalAlpha = 0.46 + 0.42 * Math.sin(phase);
    ctx.fillStyle = night ? "#fffca4" : petals ? "#ffc6cd" : "#fffde2";
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = night ? 12 : 5;
    ctx.beginPath();
    ctx.ellipse(
      x,
      y,
      (petals ? 5 : 2) * c + 0.5,
      0.4 + c * Math.abs(Math.cos(phase)),
      phase,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  if (!night) {
    ctx.strokeStyle = "#193750";
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 1.25;
    for (let i = 0; i < 7; i++) {
      const x = ((t * 28) % (w + 360)) - 80 - i * 31;
      const y = h * 0.225 + 12 * Math.sin(t * 0.45 + i) + i * 5;
      const wing = 4 * Math.sin(t * 4 + i * 2) - 2;
      ctx.beginPath();
      ctx.moveTo(x - 6, y + wing);
      ctx.quadraticCurveTo(x - 2, y - 2, x, y);
      ctx.quadraticCurveTo(x + 2, y - 2, x + 6, y + wing);
      ctx.stroke();
    }
  }
  frame = requestAnimationFrame(draw);
}
function restartSky() {
  cancelAnimationFrame(frame);
  draw(performance.now());
}
reduced.addEventListener("change", restartSky);
document.addEventListener("visibilitychange", restartSky);
restartSky();
