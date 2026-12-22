// 画像の中央上部を重視し、髪や衣装の色を優先する。
const samples = new Map();
export function detectColor(src) {
    if (!src) return Promise.resolve("red");
    if (!samples.has(src)) {
        samples.set(src, sample(src).catch(() => {
            samples.delete(src);
            return "red";
        }));
    }
    return samples.get(src);
}

async function sample(src) {
    const image = new Image();
    image.src = src;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0, 64, 64);
    const pixels = ctx.getImageData(0, 0, 64, 64).data;
    const scores = new Map();
    let total = 0;
    for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i], g = pixels[i+1], b = pixels[i+2];
        const max = Math.max(r,g,b), min = Math.min(r,g,b), delta = max-min;
        if (pixels[i+3] < 150 || max < 42 || min > 235) continue;
        const x = (i/4 % 64 - 32)/22, y = ((i >> 8) - 20)/22;
        const weight = .08 + Math.exp(-x*x - y*y);
        total += weight;
        if (delta < 24) continue;
        const sector = max === r ? (g-b)/delta : max === g ? (b-r)/delta+2 : (r-g)/delta+4;
        const hue = (sector*60+360)%360;
        const color = hue < 15 || hue >= 345 ? "red" : hue < 42 ? "orange" :
            hue < 72 ? "yellow" : hue < 166 ? "green" : hue < 202 ? "cyan" :
            hue < 254 ? "blue" : hue < 297 ? "purple" : "pink";
        const skin = hue < 40 && r > 190 && b > 115 && delta < 110;
        const score = weight * (delta/128)**1.4 * (skin ? .09 : 1);
        scores.set(color, (scores.get(color) || 0) + score);
    }
    let best = "gray", threshold = total * .045;
    for (const [color, score] of scores) {
        if (score > threshold) { best = color; threshold = score; }
    }
    return best;
}
