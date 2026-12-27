import {build, context} from "esbuild";
import {cp, mkdir, readFile, writeFile} from "node:fs/promises";

const serve = process.argv.includes("--serve");
const options = {
  entryPoints: {app: "src/index.js"},
  entryNames: serve ? "[name]" : "[name]-[hash]",
  outdir: "build", bundle: true, minify: !serve, metafile: true,
  loader: {".js": "jsx"}, jsx: "automatic", target: "es2020",
  define: {"process.env.NODE_ENV": JSON.stringify(serve ? "development" : "production")},
};
await mkdir("build", {recursive: true});
await cp("public", "build", {recursive: true, filter: name => name !== "public/index.html"});
const template = await readFile("public/index.html", "utf-8");

async function html(js, css) {
  const output = template.replace("{{script}}", js).replace("{{style}}", css);
  await writeFile("build/index.html", output);
}

if (serve) {
  const session = await context(options);
  await html("app.js", "app.css");
  await session.watch();
  await session.serve({servedir: "build", host: "127.0.0.1", port: 3000});
  console.log("Open http://127.0.0.1:3000/ — restart after updating public data.");
} else {
  const result = await build(options);
  const files = Object.keys(result.metafile.outputs);
  const asset = ext => files.find(f => f.endsWith(ext)).slice("build/".length);
  await html(asset(".js"), asset(".css"));
  console.log("Built", files.join(", "));
}
