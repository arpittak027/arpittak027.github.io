/* ==========================================================================
   OrbitalDither & OrbitalDrift — Procedural Pointillist Canvas Engine
   Ported from OrbitalDither.tsx + OrbitalDrift.tsx (1600x900 artboard, 16:9).
   Supports both dark mode (black night sky) and light mode (cobalt ink on
   warm paper #faf8f3) to match the portfolio theme.
   ========================================================================== */

(function (global) {
  'use strict';

  const { abs, sin, cos, sqrt, exp, pow, floor, min, max, PI } = Math;
  const tau = PI * 2;
  const clip = (a) => max(0, min(1, a));
  const mix = (a, b, c) => a + (b - a) * c;
  const bell = (x) => exp(-x * x);
  const ease = (x) => {
    x = clip(x);
    return x * x * (3 - 2 * x);
  };

  const white = [1, 1, 1];
  const ice = [0.72, 0.84, 1];
  const silver = [0.85, 0.9, 1];
  const sun = [1, 0.69, 0.43];
  const rose = [1, 0.34, 0.29];
  const azure = [0.29, 0.59, 1];
  const starsRGB = [white, ice, silver, sun, azure, rose, white, silver, ice];

  function createSpace(scene, W, H) {
    const d = W / 1600;
    const size = W * H;
    const base = new Float32Array(3 * size);
    const frame = new Float32Array(3 * size);
    const threshold = new Float32Array(size);
    const lut = new Float32Array(8192);

    let seed = 751;
    function rand() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    const oneOf = (options) => options[floor(rand() * options.length)];
    const noiseTable = Float32Array.from({ length: 65536 }, rand);

    function noise(x, y) {
      const i = floor(x);
      const j = floor(y);
      const k = (i + 257 * j) & 65535;
      const a = ease(x - i);
      const b = ease(y - j);
      return mix(
        mix(noiseTable[k], noiseTable[(k + 1) & 65535], a),
        mix(noiseTable[(k + 257) & 65535], noiseTable[(k + 258) & 65535], a),
        b
      );
    }

    function fbm(x, y, count = 5) {
      let val = 0;
      let amp = 0.53;
      for (let k = 0; k < count; k++) {
        val += noise(x, y) * amp;
        const tx = x * 1.62 - y * 1.31 + 19;
        y = x * 1.31 + y * 1.62 + 37;
        x = tx;
        amp *= 0.5;
      }
      return val;
    }

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let v = 0;
        for (let j = 0; j < 3; j++) {
          v = v * 4 + ((((x ^ y) >> j) & 1) * 2 + ((y >> j) & 1));
        }
        threshold[y * W + x] = ((v + 0.5) / 64 - 0.5) * 0.84 + (rand() - 0.5) * 0.38;
      }
    }

    for (let i = 0; i < lut.length; i++) {
      lut[i] = 255 * (1 - exp(-i / 1010));
    }

    let buf = base;

    function add(p, c, v) {
      buf[p] += v * c[0];
      buf[p + 1] += v * c[1];
      buf[p + 2] += v * c[2];
    }

    function dust(x, y, c, v) {
      x *= d;
      y *= d;
      if (x < 0 || y < 0 || x >= W - 1 || y >= H - 1) return;
      const ix = x | 0;
      const iy = y | 0;
      const k = (iy * W + ix) * 3;
      x -= ix;
      y -= iy;
      add(k, c, v * (1 - x) * (1 - y));
      add(k + 3, c, v * x * (1 - y));
      add(k + W * 3, c, v * (1 - x) * y);
      add(k + W * 3 + 3, c, v * x * y);
    }

    function glow(x, y, r, c, v) {
      x *= d;
      y *= d;
      r *= d;
      const xx = max(0, floor(x - r));
      const yy = max(0, floor(y - r));
      const inv = 1 / (r * r);
      for (let j = yy; j <= min(H - 1, y + r); j++) {
        for (let i = xx; i <= min(W - 1, x + r); i++) {
          const n = 1 - ((j - y) ** 2 + (i - x) ** 2) * inv;
          if (n > 0) add((j * W + i) * 3, c, v * n * n * n);
        }
      }
    }

    function flare(x, y, c, v) {
      dust(x, y, c, v * 2.1);
      if (v > 0.35) glow(x, y, 1.8 + v * 0.36, c, v * 0.53);
      if (v > 0.82) glow(x, y, 3 + v * 2.8, c, v * 0.11);
      if (v > 1.45) glow(x, y, 12 + v * 4, c, v * 0.026);
      if (v > 2.8) {
        for (let j = 1; j < 8; j++) {
          const e = v * 0.14 * bell(j / 3.5);
          dust(x + j, y, c, e);
          dust(x - j, y, c, e);
          dust(x, y + j, c, e);
          dust(x, y - j, c, e);
        }
      }
    }

    const stars = [];
    const moving = [];
    const trail = [];
    const isFlight = scene === 'ascent';
    const isRing = scene === 'drift';

    function sky() {
      for (let j = 0; j < 5500; j++) {
        const x = rand() * 1600;
        const y = rand() * 900;
        const c = oneOf(starsRGB);
        if (rand() < 0.08) {
          stars.push({
            x,
            y,
            hue: c,
            phase: rand() * tau,
            freq: 2 + floor(rand() * 4),
            size: 0.025 + rand() ** 8 * 0.94
          });
        } else {
          dust(x, y, c, 0.015 + 0.295 * rand() ** 7);
        }
      }
    }

    function planet() {
      for (let j = 0; j < H; j++) {
        for (let i = 0; i < W; i++) {
          const x = i / d - 1850;
          const y = j / d - 2020;
          const k = (j * W + i) * 3;
          const height = 1880 - sqrt(x * x + y * y);
          if (height < -180) continue;
          const theta = Math.atan2(x, -y) + 0.589;
          const sunlit = bell(theta * 3.8);
          if (height > 0) {
            const u = theta * 21;
            const v = sqrt(height) * 0.91;
            const a = fbm(u, v, 4);
            const b = fbm(u * 3.8 + a * 2, v * 2.8 + a * 2);
            const cloud = (0.06 + 1.6 * b ** 3) * (0.1 + a * 1.65) * exp(-height / 138) * sunlit;
            base[k] = cloud * 0.51;
            base[k + 1] = cloud * 0.68;
            base[k + 2] = cloud * 0.79;
            if (height > 6 && height < 330) moving.push(k, cloud, theta * 93 + height * 0.077);
          }
          const h = height;
          const light = sunlit ** 1.5;
          add(k, [0.23, 0.55, 1], light * (0.58 * bell(h / 56) + 0.14 * bell(h / 105)));
          add(k, [0.74, 0.87, 1], light * (2.45 * exp(-abs(h) / (h < 0 ? 17 : 12)) + 0.48 * bell(h / 26)));
        }
      }
    }

    function flight(t) {
      const a = t * tau;
      const cx = 845 + sin(a) * 34;
      const cy = 525 - 26 * sin(a) + 6 * sin(2 * a);
      const angle = -0.66 + 0.032 * cos(a);
      const ca = cos(angle);
      const sa = sin(angle);

      for (let l = 0; l < 765 * d; l++) {
        const z = l / d;
        const f = z / 765;
        const spread = 3.2 + f * 24;
        const turbulence =
          sin(z * 0.071 - 24 * a) * 0.1 +
          sin(z * 0.29 - 59 * a) * 0.078 +
          sin(z * 0.034 - 13 * a) * 0.167;
        const width = (2.8 + f * 9) * (1 + turbulence);
        for (let side = -1; side <= 1; side += 2) {
          const center = side * spread + f * 4 * sin(z * 0.053 - 12 * a + side);
          const X = cx - ca * z - sa * center;
          const Y = cy - sa * z + ca * center;
          if (Y > 949) continue;
          const c = [1, 0.68 - 0.47 * f, 0.53 - 0.45 * f];
          const power = (0.9 + sin(z * 0.061 - 18 * a) * 0.075) * 5.3 * ease((1 - f) * 1.32) * (1 - 0.79 * f);
          for (let m = -width * 2.4 * d; m < width * 2.4 * d; m++) {
            const offset = m / d;
            const k = offset / width;
            dust(X - sa * offset, Y + ca * offset, c, power * (bell(k) + 0.067 * bell(k * 0.38)));
          }
          if (l % 5 === 0) glow(X, Y, width * 4 + 6, c, 0.023 * power);
        }
      }

      for (let j = -110 * d; j < 42 * d; j++) {
        for (let i = -20 * d; i < 127 * d; i++) {
          const u = (i * ca + j * sa) / d;
          const v = (j * ca - i * sa) / d;
          if (u < 0 || u > 126) continue;
          const body = u < 17 ? 6.2 : u < 64 ? 7.4 : (7.4 * (126 - u)) / 62;
          const tail = u > 7 && u < 48 ? min(20, 6 + (u - 7) * 4, 6 + (48 - u) * 0.49) : 0;
          const fin = u > 2 && u < 28 ? min(13, 5 + (u - 2) * 3, (28 - u) * 0.94) : 0;
          const crown = 2.8 * bell((u - 84) / 10);
          if (v < -max(body + crown, tail, fin) || v > max(body, tail * 0.77, fin)) continue;
          const px = (cx * d + i) | 0;
          const py = (cy * d + j) | 0;
          if (px < 0 || px >= W || py < 0 || py >= H) continue;
          const p = (py * W + px) * 3;
          const shine = v < -body - crown + 1.1 && u > 67 ? 0.06 + 0.49 * bell((u - 82) / 6) : 0.003;
          frame[p] = shine;
          frame[p + 1] = shine * 1.1;
          frame[p + 2] = shine * 1.27;
        }
      }
    }

    function lanes() {
      for (let n = 0; n < 3600; n++) {
        const r = 1.65 * (n / 3600) ** 1.32;
        const shade = rand();
        const val = (0.18 + 0.85 * shade ** 3) * (0.58 + noise(r * 82, 5)) * (0.27 + 0.97 * noise(r * 26, 4));
        const tone = [0.2 + 0.39 * exp(-r * 6), 0.52 + 0.33 * exp(-r * 6), 1];
        const strength = val * exp(-2.28 * r) * d * d;
        for (let j = 0; j < 1210; j++) {
          const u = -0.31 + (1.75 * (j + rand())) / 1210;
          const x = 480 + (1130 + 410 * r) * u * u - 460 * r;
          const y = 188 + 355 * u + 41 * u * u + r * (192 + 309 * u);
          const fade = ease((u + 0.29) * 4.6) * ease((1.38 - u) * 3.2);
          const v = fade * (strength * (0.81 + rand() ** 3 * 0.84) + d * d * exp(-r * 50) * 1.14);
          dust(x, y, tone, v);
          if (r < 0.034) dust(x, y, white, 1.7 * fade * exp(-r * 110) * d * d);
        }
      }
      for (let i = 0; i < 30700; i++) {
        const r = rand() * 1.83;
        trail.push(
          r,
          rand(),
          1 + floor(rand() * 2),
          (0.09 + rand() ** 6 * 2.3) * (0.33 + 0.67 * rand()),
          rand() * tau
        );
      }
    }

    function drift(t) {
      for (let i = 0; i < trail.length; i += 5) {
        const r = trail[i];
        const u = ((trail[i + 1] + t * trail[i + 2]) % 1) * 1.84 - 0.36;
        const x = 480 + (1130 + 410 * r) * u * u - 460 * r;
        const y = 188 + 355 * u + 41 * u * u + r * (192 + 309 * u);
        if (x < -24 || x > 1624 || y < 0 || y > 924) continue;
        const fade = ease((u + 0.32) * 4.3) * ease((1.45 - u) * 4) * ease((1.83 - r) * 1.14);
        const light = trail[i + 3] * fade * (0.74 + 0.27 * sin(trail[i + 4] + t * tau * 4));
        const vx = 2 * (1130 + 410 * r) * u;
        const vy = 355 + 82 * u + r * 309;
        const l = 0.001 * (1 + 2.2 * r);
        for (let a = -3; a <= 3; a++) {
          dust(x + (vx * l * a) / 3, y + (vy * l * a) / 3, ice, light * (1 - 0.21 * abs(a)));
        }
        if (light > 0.56) glow(x, y, 4, azure, light * 0.23);
      }
    }

    function lens() {
      for (let j = 0; j < H; j++) {
        for (let i = 0; i < W; i++) {
          const xx = i / d - 811;
          const yy = j / d - 450;
          const x = xx * 0.903 + yy * 0.43;
          const y = -xx * 0.43 + yy * 0.903;
          const p = (j * W + i) * 3;
          const r = sqrt(x * x + y * y);
          const phi = Math.atan2(y, x);
          const back = y < 0;
          const ring = 195;

          const l = abs(x) / 865;
          const outer = sqrt(max(0, 1 - l * l));
          const side = 0.78 + (0.36 * x) / 640;
          const rim = r - 195;
          if (r < 192 && y < 0) continue;
          if (y > 68 && r > 166) {
            const edge = r - 195 + 10 * cos(phi * 2);
            const fade = ease((y - 68) / 68);
            add(p, [0.26, 0.54, 1], fade * 0.75 * bell((edge - 3) / 4));
            add(p, [1, 0.37, 0.072], fade * 1.7 * bell((edge + 2) / 3));
          }
          if (r < 195 && y < 0) continue;
          const lensing = 182 * exp(-pow(abs(x) / 226, 2.5));
          const width = 99 * outer;
          const scale = back ? width + lensing : width * 0.78;
          if (scale < 1) continue;

          const e = back ? r - ring : y - 25 - 10 * bell(x / 199);
          const f = back ? ease((r - 192) / 6) : ease((y - 18) / 10 + ease((abs(x) - 175) / 115) * 3);
          const distance = back
            ? sqrt((x / 763) ** 2 + ((y + lensing) / 115) ** 2)
            : sqrt((x / 763) ** 2 + (y / 122) ** 2);
          const fade = ease((812 - abs(x)) / 251);
          const lensGlow = bell((x - 324) / 143) * bell((y + 6) / 57);
          add(p, [1, 0.91, 0.82], lensGlow * 3.9 * ease((x - 186) / 60));
          add(p, [1, 0.42, 0.015], 1.8 * bell((x + 606) / 110) * bell((y + 27) / 32));
          const wave = distance + 0.018 * sin(phi * 6 + distance * 7) + 0.007 * sin(x * 0.034 + distance * 17);
          const line = 0.27 + 0.73 * noise(wave * 39, 2 + phi * 1.64);
          const glowVal = bell(distance / 0.73) * side * (back ? 2.2 : 1.23);
          const intensity =
            fade *
            f *
            (glowVal * (0.14 + line * line * 3.1) + 1.08 * bell((distance - 0.79) / 0.095) * line) *
            ease((1.14 - distance) * 5);
          const hue = wave * 27 + 0.85 * sin(phi * 4) + 1.5 * noise(wave * 17, 3);
          const color = [
            0.1 + 0.9 * (0.5 + 0.5 * cos(hue)),
            0.13 + 0.72 * (0.5 + 0.5 * cos(hue - 1.92)),
            0.13 + 0.9 * (0.5 + 0.5 * cos(hue - 3.8))
          ];
          add(p, color, intensity);
          const hot = back ? bell((rim - 25) / 45) * ease(-y / 50) : bell((e - 27) / 11) * 0.41;
          add(p, [0.81, 0.93, 1], fade * hot * f * (1.4 + 1.3 * side) * line);
          const inner = back ? rim : e;
          const g = back ? ease(-y / 32) : ease((308 - abs(x)) / 113);
          add(p, [0.13, 0.37, 1], 1.7 * bell(inner / 5) * g);
          add(p, [1, 0.24, 0.025], 1.6 * bell((inner - 6) / 3.4) * g);
          if (intensity > 0.005) {
            moving.push(p, Math.atan2(y + lensing, x) * 2 + wave * 13, wave * 89 + phi * 3, intensity);
          }
        }
      }
    }

    function shimmer(t) {
      const f = t * tau;
      if (isFlight) {
        for (let n = 0; n < moving.length; n += 3) {
          const k = moving[n];
          const shift = 0.24 * moving[n + 1] * sin(moving[n + 2] + f * 2);
          frame[k] += shift * 0.5;
          frame[k + 1] += shift * 0.65;
          frame[k + 2] += shift * 0.8;
        }
        flight(t);
        return;
      }
      for (let n = 0; n < moving.length; n += 4) {
        const k = moving[n];
        const a = moving[n + 1] - f;
        const b = moving[n + 2] + f * 3;
        const light = 0.92 + 0.46 * sin(a) + 0.185 * cos(b + 0.86 * sin(a * 3));
        const e = moving[n + 3] * 0.1;
        frame[k] = frame[k] * light + e * (1 + cos(b));
        frame[k + 1] = frame[k + 1] * light + e * (1 + cos(b + 2));
        frame[k + 2] = frame[k + 2] * light + e * (1 + cos(b + 4));
      }
    }

    function bloom(radius, gain) {
      const w = W >> 2;
      const h = H >> 2;
      const a = new Float32Array(w * h * 3);
      const b = new Float32Array(a.length);
      for (let y = 0; y < h * 4; y++) {
        for (let x = 0; x < w * 4; x++) {
          const offset = (y * W + x) * 3;
          const k = ((y >> 2) * w + (x >> 2)) * 3;
          for (let c = 0; c < 3; c++) a[k + c] += min(3, base[offset + c]) / 16;
        }
      }
      const r = max(1, Math.round((radius * d) / 4));
      const norm = 1 / (r * 2 + 1);
      for (let step = 0; step < 3; step++) {
        for (let y = 0; y < h; y++) {
          for (let c = 0; c < 3; c++) {
            let sum = 0;
            const start = y * w * 3 + c;
            for (let x = -r; x < w; x++) {
              sum += a[start + min(w - 1, x + r) * 3];
              if (x > r) sum -= a[start + (x - r - 1) * 3];
              if (x >= 0) b[start + x * 3] = sum * norm;
            }
          }
        }
        for (let x = 0; x < w * 3; x++) {
          let sum = 0;
          for (let y = -r; y < h; y++) {
            sum += b[x + min(h - 1, y + r) * w * 3];
            if (y > r) sum -= b[x + (y - r - 1) * w * 3];
            if (y >= 0) a[x + y * w * 3] = sum * norm;
          }
        }
      }
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const k = (min(h - 2, y >> 2) * w + min(w - 2, x >> 2)) * 3;
          const p = (y * W + x) * 3;
          const fx = (x & 3) * 0.25;
          const fy = (y & 3) * 0.25;
          for (let c = 0; c < 3; c++) {
            const i = k + c;
            const j = i + w * 3;
            base[p + c] += gain * mix(mix(a[i], a[i + 3], fx), mix(a[j], a[j + 3], fx), fy);
          }
        }
      }
    }

    const personX = 830;
    const personY = 547;
    const personH = 26;

    sky();
    if (isFlight) planet();
    else if (isRing) {
      lanes();
      bloom(5, 0.52);
      bloom(28, 0.28);
    } else {
      lens();
      bloom(4, 0.27);
      bloom(24, 0.126);
    }
    buf = frame;

    function walker(lightMode, out) {
      const x = personX;
      const y = personY;
      const sz = personH / 36;
      const len = 67;
      const dy = 0.31;

      for (let j = 0; j < len * d; j++) {
        const f = j / (len * d);
        const xx = floor(x * d - j);
        const yy = floor(y * d + j * dy);
        if (xx < 0 || xx >= W) continue;
        const width = d * (1.1 + 2.6 * sin(f * PI) + 2 * f);
        for (let l = floor(-width); l < width; l++) {
          const py = yy + l;
          if (py < 0 || py >= H) continue;
          const v = 0.16 + f * 0.73;
          if (lightMode) {
            const k = (py * W + xx) * 4;
            const m = 0.45 + 0.55 * v;
            out[k] *= m;
            out[k + 1] *= m;
            out[k + 2] *= m;
          } else {
            const k = (py * W + xx) * 3;
            frame[k] *= v;
            frame[k + 1] *= v;
            frame[k + 2] *= v;
          }
        }
      }

      function stroke(x1, y1, x2, y2, r, end = r, color = [0.007, 0.008, 0.012], lightRgb = [36, 34, 32]) {
        const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * sz * d * 1.7);
        for (let i = 0; i <= n; i++) {
          const f = i / max(1, n);
          const u = (x + sz * mix(x1, x2, f)) * d;
          const v = (y + sz * mix(y1, y2, f)) * d;
          const w = mix(r, end, f) * sz * d;
          for (let j = floor(v - w); j <= v + w; j++) {
            if (j < 0 || j >= H) continue;
            for (let a = floor(u - w); a <= u + w; a++) {
              if (a < 0 || a >= W) continue;
              if ((j - v) ** 2 + (a - u) ** 2 > w * w) continue;
              if (lightMode) {
                const k = (j * W + a) * 4;
                out[k] = lightRgb[0];
                out[k + 1] = lightRgb[1];
                out[k + 2] = lightRgb[2];
              } else {
                const k = (j * W + a) * 3;
                frame[k] = color[0];
                frame[k + 1] = color[1];
                frame[k + 2] = color[2];
              }
            }
          }
        }
      }

      stroke(-1.9, -14, -2.4, -7, 1.85, 1.23);
      stroke(-2.4, -7, -3, -1, 1.28, 1);
      stroke(-3, -1, -4, -0.45, 1);
      stroke(1.5, -14, 2.3, -8, 1.76, 1.36);
      stroke(2.3, -8, 3, -1, 1.28, 1);
      stroke(3, -1, 5, -0.6, 1);
      stroke(-0.33, -24, 0.25, -15, 4.75, 3.83);
      stroke(0, -26, 0, -29, 3.08, 1.8);
      stroke(0, -32, 0.3, -30, 2.7, 2.58);
      stroke(-3.85, -24, -5.44, -18, 1.45, 1.1);
      stroke(-5.44, -18, -5.1, -14, 1.1, 0.86);
      stroke(-4.65, -23, -5.33, -18, 2.1, 1.65, [0.017, 0.02, 0.03], [64, 72, 92]);
      stroke(3.67, -24, 5.4, -18, 1.37, 1.22);
      stroke(5.4, -18, 5.7, -13, 1.1, 0.86);
    }

    function meteor(t) {
      const u = (t * 3) % 1;
      if (u > 0.197) return;
      const n = floor(t * 3);
      const p = u / 0.197;
      const x = 630 + 184 * n - p * 450;
      const y = 72 + 33 * n + p * 166;
      for (let j = 0; j < 146; j++) {
        dust(x + j, y - j * 0.369, ice, 1.2 * sin(PI * p) * bell(j / 48));
      }
      glow(x, y, 6, white, sin(PI * p) * 0.53);
    }

    function render(out, t, mouse, lightMode = false) {
      t = t - floor(t);
      frame.set(base);
      if (isRing) drift(t);
      else shimmer(t);

      for (let idx = 0; idx < stars.length; idx++) {
        const s = stars[idx];
        const phase = s.phase + t * tau * s.freq;
        const p = 0.5 + 0.5 * cos(phase);
        flare(s.x, s.y, s.hue, s.size * (0.14 + p * p));
      }

      if (isRing) meteor(t);

      if (mouse && mouse.strength > 0.01) {
        const cx = mouse.x * W;
        const cy = mouse.y * H;
        for (let i = 0; i < 340; i++) {
          const r = (i / 340) ** 0.65 * 103 * d;
          const a = i * 2.4 + t * tau * (1 + (i % 2));
          const x = floor(cx + cos(a) * r);
          const y = floor(cy + sin(a) * r);
          if (x < 0 || x >= W || y < 0 || y >= H) continue;
          const k = (y * W + x) * 3;
          const e = (1 - i / 340) * mouse.strength;
          add(k, starsRGB[i % 9], e * (0.19 + frame[k] * 1.8) * (0.5 + 0.5 * sin(a * 3)));
        }
      }

      if (lightMode) {
        // Crisp cobalt-Bayer pointillism on warm paper (#faf8f3), matching PaperSky
        for (let i = 0; i < size; i++) {
          const from = i * 3;
          const to = i * 4;
          const fr = frame[from];
          const fg = frame[from + 1];
          const fb = frame[from + 2];
          const rawLum = 0.22 * fr + 0.34 * fg + 0.88 * fb;
          if (rawLum < 0.018) {
            out[to] = 250;
            out[to + 1] = 248;
            out[to + 2] = 243;
            out[to + 3] = 255;
            continue;
          }
          const th = threshold[i];
          const v = lut[min(8191, (rawLum * 980) | 0)] / 255;
          const gated = max(0, (v - 0.022) / 0.978);
          const q = clip(((gated * 5 + th) | 0) / 5);
          const ink = clip(0.16 * gated + 0.84 * q);
          if (ink <= 0.005) {
            out[to] = 250;
            out[to + 1] = 248;
            out[to + 2] = 243;
            out[to + 3] = 255;
            continue;
          }
          if (fr > fb * 1.18) {
            // Warm sun/rose star accents
            out[to] = mix(250, 224, ink);
            out[to + 1] = mix(248, 82, ink);
            out[to + 2] = mix(243, 44, ink);
          } else {
            // Deepening cobalt (#2c4ee8) to midnight sapphire (#182a84)
            const deep = max(0, (ink - 0.6) / 0.4);
            const tr = mix(44, 24, deep);
            const tg = mix(78, 42, deep);
            const tb = mix(232, 132, deep);
            out[to] = mix(250, tr, ink);
            out[to + 1] = mix(248, tg, ink);
            out[to + 2] = mix(243, tb, ink);
          }
          out[to + 3] = 255;
        }
        if (isRing) walker(true, out);
        return;
      }

      if (isRing) walker(false, out);

      for (let i = 0; i < size; i++) {
        const from = i * 3;
        const to = i * 4;
        const th = threshold[i];
        for (let c = 0; c < 3; c++) {
          const v = lut[min(8191, (frame[from + c] * 1024) | 0)];
          const q = ((v / 43 + 0.5 + th) | 0) * 43;
          out[to + c] = 0.24 * v + 0.76 * q;
        }
        out[to + 3] = 255;
      }
    }

    return render;
  }

  function mountSpace(canvas, scene = 'ascent', options = {}) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return () => {};

    const root = document.documentElement;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const controller = new AbortController();
    const opt = { passive: true, signal: controller.signal };

    let w = 0;
    let h = 0;
    let frame;
    let draw;
    let raf = 0;
    let visible = false;
    let previous = 0;
    let elapsed = 0;
    let resizeTimer = 0;
    let initTimer = 0;
    const mouse = { x: 0.5, y: 0.5, strength: 0 };
    let goal = 0;

    function isLightMode() {
      return root.classList.contains('light');
    }

    function animate(time) {
      raf = 0;
      if (!visible || document.hidden || !draw) return;
      const delta = previous ? time - previous : 0;
      if (previous && delta < 30) {
        raf = requestAnimationFrame(animate);
        return;
      }
      previous = time;
      const still = motion.matches || options.paused;
      if (!still) elapsed = (elapsed + Math.min(delta, 125)) % 12000;
      mouse.strength += (goal - mouse.strength) * 0.26;
      draw(frame.data, elapsed / 12000, mouse, isLightMode());
      ctx.putImageData(frame, 0, 0);
      if (!still || Math.abs(goal - mouse.strength) > 0.01) {
        raf = requestAnimationFrame(animate);
      }
    }

    function start() {
      if (visible && !raf && !document.hidden && draw) {
        raf = requestAnimationFrame(animate);
      }
    }

    function resize() {
      if (!canvas.clientWidth) return;
      const cap = Math.min(1920, Math.max(480, options.maxWidth || 1440));
      const width =
        16 *
        Math.floor(
          Math.min(cap, Math.max(480, canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 1.8))) / 16
        );
      if (width === w) return;
      w = width;
      h = (w * 9) / 16;
      draw = createSpace(scene, w, h);
      canvas.width = w;
      canvas.height = h;
      frame = ctx.createImageData(w, h);
      canvas.setAttribute('data-ready', 'true');
      draw(frame.data, elapsed / 12000, mouse, isLightMode());
      ctx.putImageData(frame, 0, 0);
      previous = 0;
      start();
    }

    function pointer(e) {
      if (!visible || motion.matches || options.paused) return;
      const rect = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - rect.left) / rect.width;
      mouse.y = (e.clientY - rect.top) / rect.height;
      goal = mouse.x >= 0 && mouse.x < 1 && mouse.y >= 0 && mouse.y < 1 ? 1 : 0;
      start();
    }

    function reset() {
      goal = 0;
      start();
    }

    function refresh() {
      previous = 0;
      reset();
    }

    function redrawTheme() {
      if (!draw || !frame) return;
      draw(frame.data, elapsed / 12000, mouse, isLightMode());
      ctx.putImageData(frame, 0, 0);
    }

    if (options.interactive !== false) {
      window.addEventListener('pointermove', pointer, opt);
      window.addEventListener('pointerdown', pointer, opt);
      window.addEventListener(
        'pointerup',
        (e) => {
          if (e.pointerType !== 'mouse') reset();
        },
        opt
      );
      window.addEventListener('pointercancel', reset, opt);
      document.documentElement.addEventListener('pointerleave', reset, opt);
      window.addEventListener('blur', reset, opt);
      window.addEventListener('scroll', reset, opt);
    }

    if (typeof motion.addEventListener === 'function') {
      motion.addEventListener('change', refresh, opt);
    }
    document.addEventListener('visibilitychange', refresh, opt);

    const themeObserver = new MutationObserver(() => redrawTheme());
    themeObserver.observe(root, { attributes: true, attributeFilter: ['class'] });

    const sizeObserver = new ResizeObserver(() => {
      if (!visible && !draw) return;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    });
    sizeObserver.observe(canvas);

    const viewObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          resize();
          refresh();
        } else {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { rootMargin: '240px 0px' }
    );
    viewObserver.observe(canvas);

    // Pre-build off main initial paint if not yet scrolled into view
    initTimer = window.setTimeout(() => {
      if (!draw && !document.hidden) resize();
    }, 80);

    return () => {
      visible = false;
      window.clearTimeout(initTimer);
      window.clearTimeout(resizeTimer);
      controller.abort();
      cancelAnimationFrame(raf);
      themeObserver.disconnect();
      sizeObserver.disconnect();
      viewObserver.disconnect();
      draw = undefined;
    };
  }

  function mountOrbitalDrift(canvas, options = {}) {
    return mountSpace(canvas, 'drift', options);
  }

  global.OrbitalDither = { createSpace, mountSpace };
  global.OrbitalDrift = { mount: mountOrbitalDrift };

  document.addEventListener('DOMContentLoaded', () => {
    const nodes = document.querySelectorAll('canvas[data-orbital-scene]');
    nodes.forEach((canvas) => {
      const scene = canvas.getAttribute('data-orbital-scene') || 'drift';
      mountSpace(canvas, scene, { interactive: true, paused: false, maxWidth: 1440 });
    });
  });
})(window);
