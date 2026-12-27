const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path");
const types = {
  html: "text/html",
  css: "text/css",
  js: "text/javascript",
  jpg: "image/jpeg",
  mp3: "audio/mpeg",
  mp4: "video/mp4",
};
http
  .createServer((req, res) => {
    const name = req.url.split("?")[0].slice(1) || "index.html";
    if (
      !/^[a-z0-9]+\.(html|css|js|jpg|mp3|mp4)$/.test(name) ||
      name === "server.js" ||
      !fs.existsSync(path.join(__dirname, name))
    ) {
      res.writeHead(404);
      res.end();
      return;
    }
    const file = path.join(__dirname, name),
      size = fs.statSync(file).size;
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
    const start = range ? Number(range[1]) : 0,
      end = range && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end) {
      res.writeHead(416, { "Content-Range": "bytes */" + size });
      res.end();
      return;
    }
    res.setHeader("Content-Type", types[name.split(".")[1]]);
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Content-Length", end - start + 1);
    if (range)
      res.setHeader("Content-Range", "bytes " + start + "-" + end + "/" + size);
    res.writeHead(range ? 206 : 200);
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(file, { start, end }).pipe(res);
  })
  .listen(process.env.PORT || 3000, "127.0.0.1");
