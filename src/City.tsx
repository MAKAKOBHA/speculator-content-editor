import { useEffect, useRef } from "react";
// A fixed, locally drawn skyline for the overview.
export function City() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    let seed = 314;
    const rnd = (n: number) =>
      Math.floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * n);
    function rect(x: number, y: number, w: number, h: number, c: string) {
      ctx.fillStyle = c;
      ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
    }
    const sky = ctx.createLinearGradient(0, 0, 0, 112);
    ["#102338", "#21475c", "#438489", "#f3b473"].forEach((v, j) =>
      sky.addColorStop(j / 3, v),
    );
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 640, 120);
    for (let j = 0; j < 175; j++) rect(rnd(640), rnd(61), 1, 1, "#ddffef99");
    for (let j = 0; j < 33; j++) {
      let w = Math.round(Math.sqrt(256 - (16 - j) ** 2));
      rect(462 - w, 16 + j, 2 * w, 1, "#ffe5ae");
    }
    for (let j = 0; j < 46; j++) {
      const x = rnd(635),
        y = rnd(67) + 28;
      for (let n = 0; n < 6; n++)
        rect(
          x + rnd(47),
          y + rnd(4),
          rnd(40),
          1 + rnd(3),
          y > 61 ? "#ffd3a337" : "#6da1a628",
        );
    }
    function block(x: number, y: number, w: number, c: string, lit: string) {
      rect(x, y, w, 120 - y, c);
      rect(x + 2, y - 2, w / 2, 2, c);
      if (rnd(3) === 0) rect(x + 4, y - 8, 1, 8, c);
      rect(x, y, 2, 120 - y, "#97fff421");
      for (let a = x + 3; a < x + w - 2; a += 4)
        for (let b = y + 3; b < 118; b += 5)
          if (rnd(4)) rect(a, b, 2, 2, rnd(5) ? lit : "#ffd18b");
    }
    for (let x = 0; x < 650; x += 9)
      block(x, 67 + rnd(28), 10 + rnd(10), "#306070", "#568481");
    for (let x = 0; x < 650; x += 15)
      block(x, 58 + rnd(40), 15 + rnd(13), "#19384b", "#346070");
    for (const [x, y, w] of [
      [400, 43, 22],
      [426, 62, 18],
      [517, 32, 25],
      [545, 51, 17],
      [580, 41, 33],
      [335, 59, 31],
      [375, 79, 27],
      [467, 77, 34],
    ])
      block(x, y, w, "#102637", "#24495a");
    for (let j = 0; j < 4; j++)
      rect(517 + j * 3, 32 - j * 4, 25 - j * 6, 5, "#102637");
    rect(529, 5, 1, 22, "#112435");
    rect(529, 5, 1, 2, "#ff815e");
    for (let x = 0; x < 640; x += 26)
      block(x, 94 + rnd(23), 26 + rnd(24), "#0c1826", "#1c3240");
    for (const [x, y] of [
      [365, 60],
      [604, 22],
    ]) {
      rect(x, y, 3, 121 - y, "#081622");
      for (let j = 0; j < 2; j++) rect(x - 9, y + 3 + j * 6, 21, 2, "#081622");
    }
    for (let j = 0; j < 3; j++)
      for (let x = 180; x < 640; x++) {
        let t = (x - 365) / 239;
        rect(
          x,
          (x < 365
            ? 65 + Math.sin(-t * 3) * 27
            : 65 - 38 * t + Math.sin(t * Math.PI) * (36 + j * 3)) +
            5 * j,
          1,
          1,
          "#081622",
        );
      }
  }, []);
  return <canvas ref={ref} width="640" height="120" aria-hidden />;
}
