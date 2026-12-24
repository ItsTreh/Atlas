/* ===========================================================================
   Unpacks the sculpture's geometry.

   js/anatomy-model-male-body.js holds its vertices and triangles packed by
   meshoptimizer's codecs (tools/anatomy/build-authored.mjs), about a third
   of their size, so a visitor downloads far less. Nothing is lost:
   anatomyModelBytes gives back exactly the bytes the build packed.

   Plain JavaScript rather than meshoptimizer's own WebAssembly, which the
   page's Content-Security-Policy would have to be loosened for. The codecs
   are the vertex and index parts of its reference decoder (1.3.0), by
   Jasper St. Pierre, under the MIT License:

   MIT License

   Copyright (c) 2016-2026 Arseny Kapoulkine

   Permission is hereby granted, free of charge, to any person obtaining a copy
   of this software and associated documentation files (the "Software"), to deal
   in the Software without restriction, including without limitation the rights
   to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
   copies of the Software, and to permit persons to whom the Software is
   furnished to do so, subject to the following conditions:

   The above copyright notice and this permission notice shall be included in all
   copies or substantial portions of the Software.

   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
   SOFTWARE.
   ========================================================================= */

/** A base64 string as bytes: by the browser's own decoder where it has one (Uint8Array.fromBase64, several times faster), else through atob. */
function base64Bytes(data) {
  if (typeof Uint8Array.fromBase64 === "function") return Uint8Array.fromBase64(data);
  const text = atob(data), bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return bytes;
}

/**
 * A model's geometry as the renderer uploads it: `vertexBytes` a vertex,
 * then the triangles' indices (uint32 with wideIndices, else uint16).
 */
const anatomyModelBytes = (() => {
  function assert(cond) {
    if (!cond) {
      throw new Error("The sculpture's packed data is damaged");
    }
  }

  function dezig(v) {
    // Equivalent to (v & 1) !== 0 ? ~(v >>> 1) : v >>> 1
    return (v >>> 1) ^ -(v & 1);
  }

  function decodeVertices(target, elementCount, byteStride, source) {
    assert(source[0] === 0xa0 || source[0] === 0xa1);
    const version = source[0] & 0x0f;

    const maxBlockElements = Math.min((0x2000 / byteStride) & ~0x000f, 0x100);

    const deltas = new Uint8Array(maxBlockElements * byteStride);

    const tailSize = version === 0 ? byteStride : byteStride + byteStride / 4;
    const tailDataOffs = source.length - tailSize;

    // What deltas are stored relative to
    const tempData = source.slice(tailDataOffs, tailDataOffs + byteStride);

    // Channel modes for v1
    const channels = version === 0 ? null : source.slice(tailDataOffs + byteStride, tailDataOffs + tailSize);

    let srcOffs = 1; // Skip header byte

    const headerModes = [
      [0, 2, 4, 8], // v0
      [0, 1, 2, 4], // v1, when control is 0
      [1, 2, 4, 8], // v1, when control is 1
    ];

    // Attribute blocks
    for (let dstElemBase = 0; dstElemBase < elementCount; dstElemBase += maxBlockElements) {
      const attrBlockElementCount = Math.min(elementCount - dstElemBase, maxBlockElements);
      const groupCount = ((attrBlockElementCount + 0x0f) & ~0x0f) >>> 4;
      const headerByteCount = ((groupCount + 0x03) & ~0x03) >>> 2;

      // Control modes for v1
      const controlBitsOffs = srcOffs;
      srcOffs += version === 0 ? 0 : byteStride / 4;

      // Zero out deltas to simplify logic
      deltas.fill(0x00);

      // Data blocks
      for (let byte = 0; byte < byteStride; byte++) {
        const deltaBase = byte * attrBlockElementCount;

        // Control mode for current byte for v1
        const controlMode = version === 0 ? 0 : (source[controlBitsOffs + (byte >>> 2)] >>> ((byte & 0x03) << 1)) & 0x03;

        if (controlMode === 2) {
          // All byte deltas are 0; no data is stored for this byte
          continue;
        } else if (controlMode === 3) {
          // Byte deltas are stored uncompressed with no header bits
          deltas.set(source.subarray(srcOffs, srcOffs + attrBlockElementCount), deltaBase);
          srcOffs += attrBlockElementCount;
          continue;
        }

        // Header bits are omitted for v1 when using control modes 2/3
        const headerBitsOffs = srcOffs;
        srcOffs += headerByteCount;

        for (let group = 0; group < groupCount; group++) {
          const mode = (source[headerBitsOffs + (group >>> 2)] >>> ((group & 0x03) << 1)) & 0x03;
          const modeBits = headerModes[version === 0 ? 0 : controlMode + 1][mode];

          const deltaOffs = deltaBase + (group << 4);

          if (modeBits === 0) {
            // All 16 byte deltas are 0; the size of the encoded block is 0 bytes
          } else if (modeBits === 1) {
            // Deltas are using 1-bit sentinel encoding; the size of the encoded block is [2..18] bytes
            const srcBase = srcOffs;
            srcOffs += 0x02;
            for (let m = 0; m < 0x10; m++) {
              // Bits are stored from least significant to most significant for 1-bit encoding
              const shift = m & 0x07;
              let delta = (source[srcBase + (m >>> 3)] >>> shift) & 0x01;
              if (delta === 1) delta = source[srcOffs++];
              deltas[deltaOffs + m] = delta;
            }
          } else if (modeBits === 2) {
            // Deltas are using 2-bit sentinel encoding; the size of the encoded block is [4..20] bytes
            const srcBase = srcOffs;
            srcOffs += 0x04;
            for (let m = 0; m < 0x10; m++) {
              // 0 = >>> 6, 1 = >>> 4, 2 = >>> 2, 3 = >>> 0
              const shift = 6 - ((m & 0x03) << 1);
              let delta = (source[srcBase + (m >>> 2)] >>> shift) & 0x03;
              if (delta === 3) delta = source[srcOffs++];
              deltas[deltaOffs + m] = delta;
            }
          } else if (modeBits === 4) {
            // Deltas are using 4-bit sentinel encoding; the size of the encoded block is [8..24] bytes
            const srcBase = srcOffs;
            srcOffs += 0x08;
            for (let m = 0; m < 0x10; m++) {
              // 0 = >>> 6, 1 = >>> 4, 2 = >>> 2, 3 = >>> 0
              const shift = 4 - ((m & 0x01) << 2);
              let delta = (source[srcBase + (m >>> 1)] >>> shift) & 0x0f;
              if (delta === 0xf) delta = source[srcOffs++];
              deltas[deltaOffs + m] = delta;
            }
          } else {
            // All 16 byte deltas are stored verbatim; the size of the encoded block is 16 bytes
            deltas.set(source.subarray(srcOffs, srcOffs + 0x10), deltaOffs);
            srcOffs += 0x10;
          }
        }
      }

      // Go through and apply deltas to data
      for (let elem = 0; elem < attrBlockElementCount; elem++) {
        const dstElem = dstElemBase + elem;

        for (let byteGroup = 0; byteGroup < byteStride; byteGroup += 4) {
          let channelMode = version === 0 ? 0 : channels[byteGroup >>> 2] & 0x03;
          assert(channelMode !== 0x03);

          if (channelMode === 0) {
            // Channel 0 (byte deltas): Byte deltas are stored as zigzag-encoded differences between the byte values of the element and the byte values of the previous element in the same position.
            for (let byte = byteGroup; byte < byteGroup + 4; byte++) {
              const delta = dezig(deltas[byte * attrBlockElementCount + elem]);
              const temp = (tempData[byte] + delta) & 0xff; // wrap around

              const dstOffs = dstElem * byteStride + byte;
              target[dstOffs] = tempData[byte] = temp;
            }
          } else if (channelMode === 1) {
            // Channel 1 (2-byte deltas): 2-byte deltas are computed as zigzag-encoded differences between 16-bit values of the element and the previous element in the same position.
            for (let byte = byteGroup; byte < byteGroup + 4; byte += 2) {
              const delta = dezig(deltas[byte * attrBlockElementCount + elem] + (deltas[(byte + 1) * attrBlockElementCount + elem] << 8));
              let temp = tempData[byte] + (tempData[byte + 1] << 8);

              temp = (temp + delta) & 0xffff; // wrap around

              const dstOffs = dstElem * byteStride + byte;
              target[dstOffs] = tempData[byte] = temp & 0xff;
              target[dstOffs + 1] = tempData[byte + 1] = temp >>> 8;
            }
          } else if (channelMode === 2) {
            // Channel 2 (4-byte XOR deltas): 4-byte deltas are computed as XOR between 32-bit values of the element and the previous element in the same position, with an additional rotation applied based on the high 4 bits of the channel mode byte.
            const byte = byteGroup;
            const delta =
              deltas[byte * attrBlockElementCount + elem] +
              (deltas[(byte + 1) * attrBlockElementCount + elem] << 8) +
              (deltas[(byte + 2) * attrBlockElementCount + elem] << 16) +
              (deltas[(byte + 3) * attrBlockElementCount + elem] << 24);
            let temp = tempData[byte] + (tempData[byte + 1] << 8) + (tempData[byte + 2] << 16) + (tempData[byte + 3] << 24);

            const rot = channels[byteGroup >>> 2] >>> 4;
            temp = temp ^ ((delta >>> rot) | (delta << (32 - rot))); // rotate and XOR

            const dstOffs = dstElem * byteStride + byte;
            target[dstOffs] = tempData[byte] = temp & 0xff;
            target[dstOffs + 1] = tempData[byte + 1] = (temp >>> 8) & 0xff;
            target[dstOffs + 2] = tempData[byte + 2] = (temp >>> 16) & 0xff;
            target[dstOffs + 3] = tempData[byte + 3] = temp >>> 24;
          }
        }
      }
    }

    const tailSizePadded = Math.max(tailSize, version === 0 ? 32 : 24);
    assert(srcOffs == source.length - tailSizePadded);
  }

  function readfifo(fifo, n) {
    return fifo[(fifo.offset - 1 - n) & (fifo.length - 1)];
  }

  function pushfifo(fifo, n) {
    const offset = fifo.offset;
    fifo[offset] = n;
    fifo.offset = (offset + 1) & (fifo.length - 1);
  }

  function decodeIndices(dst, count, source) {
    assert(source[0] === 0xe1);
    assert(count % 3 === 0);

    const triCount = count / 3;

    let codeOffs = 0x01;
    let dataOffs = codeOffs + triCount;
    let codeauxOffs = source.length - 0x10;

    function readLEB128() {
      let n = 0;
      for (let i = 0; ; i += 7) {
        const b = source[dataOffs++];
        n |= (b & 0x7f) << i;

        if (b < 0x80) return n;
      }
    }

    let next = 0,
      last = 0;
    const edgefifo = new Uint32Array(32);
    const vertexfifo = new Uint32Array(16);
    edgefifo.offset = 0;
    vertexfifo.offset = 0;

    function decodeIndex(v) {
      return (last += dezig(v));
    }

    let dstOffs = 0;
    for (let i = 0; i < triCount; i++) {
      const code = source[codeOffs++];
      const b0 = code >>> 4,
        b1 = code & 0x0f;

      if (b0 < 0x0f) {
        const a = readfifo(edgefifo, (b0 << 1) + 0),
          b = readfifo(edgefifo, (b0 << 1) + 1);
        let c = -1;

        if (b1 === 0x00) {
          c = next++;
          pushfifo(vertexfifo, c);
        } else if (b1 < 0x0d) {
          c = readfifo(vertexfifo, b1);
        } else if (b1 === 0x0d) {
          c = --last;
          pushfifo(vertexfifo, c);
        } else if (b1 === 0x0e) {
          c = ++last;
          pushfifo(vertexfifo, c);
        } else if (b1 === 0x0f) {
          const v = readLEB128();
          c = decodeIndex(v);
          pushfifo(vertexfifo, c);
        }

        // fifo pushes happen backwards
        pushfifo(edgefifo, b);
        pushfifo(edgefifo, c);
        pushfifo(edgefifo, c);
        pushfifo(edgefifo, a);

        dst[dstOffs++] = a;
        dst[dstOffs++] = b;
        dst[dstOffs++] = c;
      } else {
        // b0 === 0x0F
        let a = -1,
          b = -1,
          c = -1;

        if (b1 < 0x0e) {
          const e = source[codeauxOffs + b1];
          const z = e >>> 4,
            w = e & 0x0f;

          a = next++;

          if (z === 0x00) b = next++;
          else b = readfifo(vertexfifo, z - 1);

          if (w === 0x00) c = next++;
          else c = readfifo(vertexfifo, w - 1);

          pushfifo(vertexfifo, a);
          if (z === 0x00) pushfifo(vertexfifo, b);
          if (w === 0x00) pushfifo(vertexfifo, c);
        } else {
          const e = source[dataOffs++];
          if (e === 0x00) next = 0;

          const z = e >>> 4,
            w = e & 0x0f;

          if (b1 === 0x0e) a = next++;
          else a = decodeIndex(readLEB128());

          if (z === 0x00) b = next++;
          else if (z === 0x0f) b = decodeIndex(readLEB128());
          else b = readfifo(vertexfifo, z - 1);

          if (w === 0x00) c = next++;
          else if (w === 0x0f) c = decodeIndex(readLEB128());
          else c = readfifo(vertexfifo, w - 1);

          pushfifo(vertexfifo, a);
          if (z === 0x00 || z === 0x0f) pushfifo(vertexfifo, b);
          if (w === 0x00 || w === 0x0f) pushfifo(vertexfifo, c);
        }

        pushfifo(edgefifo, a);
        pushfifo(edgefifo, b);
        pushfifo(edgefifo, b);
        pushfifo(edgefifo, c);
        pushfifo(edgefifo, c);
        pushfifo(edgefifo, a);

        dst[dstOffs++] = a;
        dst[dstOffs++] = b;
        dst[dstOffs++] = c;
      }
    }
  }

  return function anatomyModelBytes(model) {
    const { vertexCount, vertexBytes, indexCount, packed } = model, stride = packed.stride;
    const wide = new Uint8Array(vertexCount * stride), indices = new Uint32Array(indexCount);
    decodeVertices(wide, vertexCount, stride, base64Bytes(packed.vertices));
    decodeIndices(indices, indexCount, base64Bytes(packed.indices));
    const list = model.wideIndices ? indices : Uint16Array.from(indices);
    const out = new Uint8Array(vertexCount * vertexBytes + list.byteLength);
    // The codec works in fours, so a vertex was padded to `stride`.
    for (let v = 0, from = 0, to = 0; v < vertexCount; v++, from += stride, to += vertexBytes)
      for (let k = 0; k < vertexBytes; k++) out[to + k] = wide[from + k];
    out.set(new Uint8Array(list.buffer), vertexCount * vertexBytes);
    return out;
  };
})();
