/**
 * Pure-JS ISO/IEC 18004 QR Code encoder (Byte mode, Error Correction Level M, Versions 1–10).
 * Generates scannable QR code matrices, inline SVG strings, and SVG data URLs with zero dependencies.
 */

// Alignment pattern center coordinates for Versions 1–10
const ALIGN_POS = [
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50]
]

// EC Level M block spec per version (1..10):
// [ecPerBlock, g1Blocks, g1DataCW, g2Blocks, g2DataCW]
const EC_M_TABLE = [
  [10, 1, 16, 0, 0], // v1  (total 26, data 16)
  [16, 1, 28, 0, 0], // v2  (total 44, data 28)
  [26, 1, 44, 0, 0], // v3  (total 70, data 44)
  [18, 2, 32, 0, 0], // v4  (total 100, data 64)
  [24, 2, 43, 0, 0], // v5  (total 134, data 86)
  [16, 4, 27, 0, 0], // v6  (total 172, data 108)
  [18, 4, 31, 0, 0], // v7  (total 196, data 124)
  [22, 2, 38, 2, 39], // v8  (total 242, data 154)
  [22, 3, 36, 2, 37], // v9  (total 292, data 182)
  [26, 4, 43, 1, 44] // v10 (total 346, data 216)
]

// GF(256) log / antilog tables with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)
;(function initGalois() {
  let x = 1
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x
    GF_LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11d
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255]
  }
})()

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0
  return GF_EXP[GF_LOG[a] + GF_LOG[b]]
}

function rsGenerator(degree) {
  let poly = [1]
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0)
    const factor = GF_EXP[i]
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j]
      next[j + 1] ^= gfMul(poly[j], factor)
    }
    poly = next
  }
  return poly
}

function rsRemainder(data, ecLen) {
  const gen = rsGenerator(ecLen)
  const rem = new Uint8Array(ecLen)
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0]
    for (let j = 0; j < ecLen - 1; j++) {
      rem[j] = rem[j + 1] ^ gfMul(gen[j + 1], factor)
    }
    rem[ecLen - 1] = gfMul(gen[ecLen], factor)
  }
  return rem
}

function toUtf8Bytes(str) {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(str))
  }
  const utf8 = unescape(encodeURIComponent(str))
  const bytes = []
  for (let i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i))
  return bytes
}

function chooseVersion(byteLen) {
  for (let v = 1; v <= EC_M_TABLE.length; v++) {
    const [, g1B, g1D, g2B, g2D] = EC_M_TABLE[v - 1]
    const totalDataCW = g1B * g1D + g2B * g2D
    const countBits = v <= 9 ? 8 : 16
    const overheadBits = 4 + countBits
    const capacityBytes = Math.floor((totalDataCW * 8 - overheadBits) / 8)
    if (byteLen <= capacityBytes) return v
  }
  return EC_M_TABLE.length
}

function buildCodewords(bytes, version) {
  const [ecLen, g1B, g1D, g2B, g2D] = EC_M_TABLE[version - 1]
  const totalDataCW = g1B * g1D + g2B * g2D
  const countBits = version <= 9 ? 8 : 16

  const bits = []
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1)
  }

  // Mode indicator: Byte = 0100
  pushBits(0x4, 4)
  pushBits(bytes.length, countBits)
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8)

  // Terminator (up to 4 zero bits)
  const maxBits = totalDataCW * 8
  const term = Math.min(4, maxBits - bits.length)
  for (let i = 0; i < term; i++) bits.push(0)
  while (bits.length % 8 !== 0) bits.push(0)

  const dataCW = []
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]
    dataCW.push(b)
  }
  const padBytes = [0xec, 0x11]
  let padIdx = 0
  while (dataCW.length < totalDataCW) {
    dataCW.push(padBytes[padIdx % 2])
    padIdx++
  }

  // Split into blocks and compute RS ECC
  const dataBlocks = []
  const ecBlocks = []
  let offset = 0
  for (let b = 0; b < g1B; b++) {
    const slice = dataCW.slice(offset, offset + g1D)
    offset += g1D
    dataBlocks.push(slice)
    ecBlocks.push(rsRemainder(slice, ecLen))
  }
  for (let b = 0; b < g2B; b++) {
    const slice = dataCW.slice(offset, offset + g2D)
    offset += g2D
    dataBlocks.push(slice)
    ecBlocks.push(rsRemainder(slice, ecLen))
  }

  // Interleave data codewords, then EC codewords
  const out = []
  const maxDataLen = Math.max(g1D, g2D)
  for (let i = 0; i < maxDataLen; i++) {
    for (let b = 0; b < dataBlocks.length; b++) {
      if (i < dataBlocks[b].length) out.push(dataBlocks[b][i])
    }
  }
  for (let i = 0; i < ecLen; i++) {
    for (let b = 0; b < ecBlocks.length; b++) {
      out.push(ecBlocks[b][i])
    }
  }
  return out
}

function formatBits(mask) {
  // EC Level M = 00, combined with 3-bit mask
  const data = (0x0 << 3) | (mask & 0x7)
  let rem = data << 10
  for (let i = 4; i >= 0; i--) {
    if (rem & (1 << (i + 10))) rem ^= 0x537 << i
  }
  return ((data << 10) | rem) ^ 0x5412
}

function versionBits(version) {
  let rem = version << 12
  for (let i = 5; i >= 0; i--) {
    if (rem & (1 << (i + 12))) rem ^= 0x1f25 << i
  }
  return (version << 12) | rem
}

function maskBit(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0
    case 1: return r % 2 === 0
    case 2: return c % 3 === 0
    case 3: return (r + c) % 3 === 0
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
    default: return false
  }
}

function createBaseMatrix(version) {
  const size = 17 + 4 * version
  const modules = Array.from({ length: size }, () => new Uint8Array(size))
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size))

  const setFunc = (r, c, dark) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return
    modules[r][c] = dark ? 1 : 0
    isFunc[r][c] = 1
  }

  // Finder patterns + separators
  const drawFinder = (tr, tc) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = tr + dr
        const c = tc + dc
        if (r < 0 || r >= size || c < 0 || c >= size) continue
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6
        const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4
        setFunc(r, c, inOuter && (onBorder || inCenter))
      }
    }
  }
  drawFinder(0, 0)
  drawFinder(0, size - 7)
  drawFinder(size - 7, 0)

  // Alignment patterns
  const pos = ALIGN_POS[version - 1]
  for (let i = 0; i < pos.length; i++) {
    for (let j = 0; j < pos.length; j++) {
      const cr = pos[i]
      const cc = pos[j]
      if (isFunc[cr][cc]) continue
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc))
          setFunc(cr + dr, cc + dc, dist !== 1)
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0)
    if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0)
  }

  // Reserve format info areas & dark module
  for (let i = 0; i < 9; i++) {
    if (!isFunc[8][i]) setFunc(8, i, false)
    if (!isFunc[i][8]) setFunc(i, 8, false)
  }
  for (let i = size - 8; i < size; i++) {
    setFunc(8, i, false)
    setFunc(i, 8, false)
  }
  setFunc(size - 8, 8, true)

  // Version info for v >= 7
  if (version >= 7) {
    const vb = versionBits(version)
    for (let i = 0; i < 18; i++) {
      const bit = ((vb >>> i) & 1) === 1
      const r = Math.floor(i / 3)
      const c = size - 11 + (i % 3)
      setFunc(r, c, bit)
      setFunc(c, r, bit)
    }
  }

  return { size, modules, isFunc }
}

function writeFormat(modules, size, mask) {
  const fb = formatBits(mask)
  const bitAt = (i) => (fb >>> i) & 1

  // Around top-left finder
  for (let i = 0; i <= 5; i++) modules[8][i] = bitAt(14 - i)
  modules[8][7] = bitAt(8)
  modules[8][8] = bitAt(7)
  modules[7][8] = bitAt(6)
  for (let i = 0; i <= 5; i++) modules[5 - i][8] = bitAt(5 - i)

  // Bottom-left & top-right
  for (let i = 0; i < 7; i++) modules[size - 1 - i][8] = bitAt(14 - i)
  for (let i = 0; i < 8; i++) modules[8][size - 8 + i] = bitAt(7 - i)
}

function penaltyScore(modules, size) {
  let score = 0
  // Rule 1: runs of 5+ same color in rows and columns
  for (let r = 0; r < size; r++) {
    let run = 1
    for (let c = 1; c < size; c++) {
      if (modules[r][c] === modules[r][c - 1]) {
        run++
      } else {
        if (run >= 5) score += 3 + (run - 5)
        run = 1
      }
    }
    if (run >= 5) score += 3 + (run - 5)
  }
  for (let c = 0; c < size; c++) {
    let run = 1
    for (let r = 1; r < size; r++) {
      if (modules[r][c] === modules[r - 1][c]) {
        run++
      } else {
        if (run >= 5) score += 3 + (run - 5)
        run = 1
      }
    }
    if (run >= 5) score += 3 + (run - 5)
  }
  // Rule 2: 2x2 blocks of same color
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = modules[r][c]
      if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
        score += 3
      }
    }
  }
  return score
}

/**
 * Encode text into a 2D QR module matrix (`1` = dark, `0` = light).
 */
export function generateQrMatrix(text) {
  const bytes = toUtf8Bytes(String(text || ''))
  const version = chooseVersion(bytes.length)
  const codewords = buildCodewords(bytes, version)
  const { size, modules: base, isFunc } = createBaseMatrix(version)

  // Place data bits in 2-column zigzag
  let bitIdx = 0
  const totalBits = codewords.length * 8
  let upward = true
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col = 5
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc
        if (isFunc[r][c]) continue
        let bit = 0
        if (bitIdx < totalBits) {
          bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1
          bitIdx++
        }
        base[r][c] = bit
      }
    }
    upward = !upward
  }

  // Pick mask with lowest penalty score
  let bestMask = 0
  let bestScore = Infinity
  let bestModules = null

  for (let m = 0; m < 8; m++) {
    const candidate = base.map((row) => new Uint8Array(row))
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c] && maskBit(m, r, c)) {
          candidate[r][c] ^= 1
        }
      }
    }
    writeFormat(candidate, size, m)
    const s = penaltyScore(candidate, size)
    if (s < bestScore) {
      bestScore = s
      bestMask = m
      bestModules = candidate
    }
  }

  void bestMask
  return bestModules
}

/**
 * Render text as a crisp inline SVG QR code string.
 */
export function generateQrSvg(text, { margin = 4, darkColor = '#111111', lightColor = '#FFFFFF' } = {}) {
  const matrix = generateQrMatrix(text)
  const size = matrix.length
  const total = size + margin * 2
  const parts = []
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c]) {
        parts.push(`M${c + margin},${r + margin}h1v1h-1z`)
      }
    }
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges">` +
    `<rect width="${total}" height="${total}" fill="${lightColor}"/>` +
    `<path d="${parts.join('')}" fill="${darkColor}"/>` +
    '</svg>'
  )
}

/**
 * Render text as an `image/svg+xml` data URL suitable for `<img :src="...">`.
 */
export function generateQrDataUrl(text, options) {
  if (!text) return ''
  const svg = generateQrSvg(text, options)
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

export default {
  generateQrMatrix,
  generateQrSvg,
  generateQrDataUrl
}
