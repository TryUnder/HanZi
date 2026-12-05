const url =
  "https://huggingface.co/mnaoizyyy/charsiu-js-models/resolve/main/zh_w2v2_tiny_fc_10ms/model_quantized.onnx";

try {
  const ort = await import("onnxruntime-web");
  console.log("ort-web", ort.env.versions?.web);
  const t0 = Date.now();
  const session = await ort.InferenceSession.create(url, {
    executionProviders: ["wasm"],
    graphOptimizationLevel: "all",
  });
  console.log("session created in ms", Date.now() - t0);
  console.log("inputNames", session.inputNames, "outputNames", session.outputNames);
  const input = new ort.Tensor("float32", new Float32Array(16000), [1, 16000]);
  const t1 = Date.now();
  const out = await session.run({ input_values: input });
  console.log("run in ms", Date.now() - t1);
  const logits = out.logits;
  console.log("logits dims", logits.dims, "len", logits.data.length);
} catch (e) {
  console.log("FAILED:", e?.message ?? e);
}
