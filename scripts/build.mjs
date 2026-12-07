import { mkdir, copyFile, cp, readdir } from "node:fs/promises";
import path from "node:path";
export async function build(output = "dist") {
  // Only explicit web assets are published: never copy the repository or .env.
  await mkdir(output, { recursive: true });
  await copyFile("index.html", path.join(output, "index.html"));
  await cp("src", path.join(output, "src"), { recursive: true });
  await copyFile("index.html", path.join(output, "404.html"));
  const roots = await readdir(output);
  if (roots.some((name) => !["index.html", "404.html", "src"].includes(name)))
    throw Error("发布目录包含非站点文件，停止发布");
  console.log("Static site ready in " + output);
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve("scripts/build.mjs")
)
  await build();
