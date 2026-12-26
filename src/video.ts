export const reveals = ["Ink spread", "Zoom out", "Rise up"] as const;
export type Reveal = (typeof reveals)[number];

/** Records a 7 second animation of a finished poster. */
export function recordReveal(poster: HTMLCanvasElement, style: Reveal, land: string): Promise<File> {
  const W = 1080, H = Math.round((1080 * poster.height) / poster.width / 2) * 2;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const type = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((t) => window.MediaRecorder?.isTypeSupported(t));
  if (!type || !c.captureStream) return Promise.reject(new Error("unsupported"));
  const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  const draw = (s: number) => {
    g.globalAlpha = 1;
    g.fillStyle = land;
    g.fillRect(0, 0, W, H);
    const p = ease(s / 4.5);
    g.save();
    if (style === "Ink spread") {
      g.beginPath();
      g.arc(W / 2, H * 0.45, Math.hypot(W, H) * p, 0, Math.PI * 2);
      g.clip();
      g.drawImage(poster, 0, 0, W, H);
    } else if (style === "Zoom out") {
      const k = 1 + 3 * (1 - p);
      g.globalAlpha = ease(s / 1);
      g.drawImage(poster, (W - W * k) / 2, (H - H * k) / 2, W * k, H * k);
    } else {
      g.beginPath();
      g.rect(0, H * (1 - p), W, H * p);
      g.clip();
      g.drawImage(poster, 0, 0, W, H);
    }
    g.restore();
  };
  return new Promise((resolve, reject) => {
    draw(0);
    const stream = c.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8_000_000 });
    const parts: Blob[] = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    rec.onerror = () => reject(new Error("record failed"));
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const ext = type.includes("mp4") ? "mp4" : "webm";
      resolve(new File(parts, `rekha-reveal.${ext}`, { type: `video/${ext}` }));
    };
    const start = performance.now();
    const frame = (now: number) => {
      const s = (now - start) / 1000;
      draw(s);
      if (s < 7) requestAnimationFrame(frame);
      else rec.stop();
    };
    rec.start();
    requestAnimationFrame(frame);
  });
}
