import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const EMPTY_I32 = new Int32Array(0);

// In-place UTF-8 blank squeezer: 0x20 (space), 0x09 (tab), and 0x0A (LF) never
// appear inside multi-byte UTF-8 sequences, and w <= spanStart <= i holds throughout.
function squeeze(buf) {
  const n = buf.length;
  if (n === 0) return 0;

  const useI32 = (buf.byteOffset & 3) === 0 && n >= 16;
  const i32 = useI32 ? new Int32Array(buf.buffer, buf.byteOffset, n >> 2) : EMPTY_I32;
  const i32Len = i32.length;

  let w = 0;
  let i = 0;
  let hasContent = false;

  while (i < n) {
    const spanStart = i;

    // Scan a maximal clean span (bytes that can stay verbatim).
    while (i < n) {
      const b = buf[i];
      if (b > 0x20) {
        hasContent = true;
        i++;
        while (i < n && (i & 3) !== 0 && buf[i] > 0x20) i++;
        if ((i & 3) === 0 && i < n && buf[i] > 0x20) {
          let k = i >> 2;
          while (k < i32Len) {
            const v = i32[k];
            if (((v - 0x21212121) & ~v & 0x80808080) !== 0) break;
            k++;
          }
          i = k << 2;
          while (i < n && buf[i] > 0x20) i++;
        }
      } else if (b === 0x20) {
        if (!hasContent || i + 1 >= n || buf[i + 1] <= 0x20) break;
        i += 2;
      } else if (b === 0x0a) {
        hasContent = false;
        i++;
      } else if (b === 0x09) {
        break;
      } else {
        hasContent = true;
        i++;
      }
    }

    // Flush the clean span [spanStart, i) in-place.
    if (i > spanStart) {
      if (w === spanStart) {
        w = i;
      } else {
        const len = i - spanStart;
        if (len >= 32) {
          buf.copyWithin(w, spanStart, i);
          w += len;
        } else {
          for (let j = spanStart; j < i; j++) buf[w++] = buf[j];
        }
      }
    }

    if (i >= n) break;

    // Skip the maximal run of spaces (0x20) and tabs (0x09).
    i++;
    while (i < n && (i & 3) !== 0) {
      const c = buf[i];
      if (c !== 0x20 && c !== 0x09) break;
      i++;
    }
    if ((i & 3) === 0 && i < n && (buf[i] === 0x20 || buf[i] === 0x09)) {
      let k = i >> 2;
      while (k < i32Len) {
        const v = i32[k];
        if (v !== 0x20202020 && v !== 0x09090909) {
          const a = v ^ 0x20202020;
          const t = v ^ 0x09090909;
          if (((((a & 0x7f7f7f7f) + 0x7f7f7f7f) | a) & (((t & 0x7f7f7f7f) + 0x7f7f7f7f) | t) & 0x80808080) !== 0) {
            break;
          }
        }
        k++;
      }
      i = k << 2;
      while (i < n) {
        const c = buf[i];
        if (c !== 0x20 && c !== 0x09) break;
        i++;
      }
    }

    // Emit one space only if this blank run lies strictly between content on the same line.
    if (hasContent && i < n && buf[i] !== 0x0a) {
      buf[w++] = 0x20;
    }
  }

  return w;
}

const entries = readdirSync("/input");
const inputName = entries.find((name) => name.endsWith(".in")) ?? entries[0];
if (!inputName) {
  throw new Error("No input file found in /input");
}

const id = inputName.endsWith(".in") ? inputName.slice(0, -3) : inputName;
const buf = readFileSync(`/input/${inputName}`);
const outLen = squeeze(buf);

mkdirSync("/output", { recursive: true });
writeFileSync(`/output/${id}.out`, buf.subarray(0, outLen));
