import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const url =
  "https://huggingface.co/mnaoizyyy/charsiu-js-models/resolve/main/zh_w2v2_tiny_fc_10ms/model_quantized.onnx";
const dir = join(homedir(), ".cache", "charsiu-js");
const file = join(dir, "zh_w2v2_tiny_fc_10ms__model_quantized.onnx");

if (!existsSync(file)) {
  await mkdir(dir, { recursive: true });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download failed ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(file, buf);
  console.log("downloaded", (buf.length / 1024 / 1024).toFixed(1), "MB");
} else {
  console.log("already cached");
}
console.log(file);
