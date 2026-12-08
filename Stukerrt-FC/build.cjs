const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = __dirname;
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const write = (file, data) => {
  const resolved = path.resolve(root, file);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  fs.writeFileSync(resolved + ".tmp", data);
  fs.renameSync(resolved + ".tmp", resolved);
};
const script = ["matchday","openplay","report","reserves","core"].map(name=>read("src/"+name+".js")).join("\n") + "\n(function(){\n" + ["match", "goals", "stadium", "cards", "crests", "posters", "analysis", "clubhouse", "training", "attack-drill", "attack-training", "browser-store", "audio", "studio"].map(name => read("src/" + name + ".js")).join("\n") + "\n})();";
new vm.Script(script);
const css = read("src/studio.css");
const app = '<div id="app"></div>';
const head = '<!doctype html><html lang="nb"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stukerrt FC · Kampsending</title>';
const inline = flag => '<style>' + css + '</style>' + app + '<script>' + flag + script.replace(/<\/script/gi,"<\\/script") + '</script>';
write("dist/game.js",script);
write("dist/style.css",css);
write("dist/index.html",head + '<link rel="stylesheet" href="/style.css"></head><body>' + app + '<script src="/game.js"></script></body></html>');
write("../Stukerrt-FC-preview.html",head + '</head><body>' + inline("") + '</body></html>');
write("../tmp/stukerrt-match-embed.html",inline("window.SFC_EMBEDDED=true;\n"));


