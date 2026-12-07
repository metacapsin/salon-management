// Phone ki JPEG photo ke andar GPS location chhupi hoti he (home studio ke liye ghar ka pata). Upload par EXIF/XMP hata dete hain;
// sirf "photo kis taraf ghumi he" wali value bachate hain, taaki photo tedhi na dikhe.
const EXIF = 'Exif\0\0'

function orientationOf(segment) {
  const tiff = segment.subarray(10)
  const le = tiff.toString('ascii', 0, 2) === 'II'
  const u16 = (o) => (le ? tiff.readUInt16LE(o) : tiff.readUInt16BE(o))
  const ifd = le ? tiff.readUInt32LE(4) : tiff.readUInt32BE(4)
  for (let i = 0; i < u16(ifd); i += 1) {
    const entry = ifd + 2 + i * 12
    if (u16(entry) === 0x0112) return u16(entry + 8)
  }
  return 1
}

// Sirf orientation wala chhota EXIF block
function orientationSegment(value) {
  const body = Buffer.from([0x4d, 0x4d, 0x00, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, value, 0, 0, 0, 0, 0, 0])
  const head = Buffer.from([0xff, 0xe1, 0, 0])
  head.writeUInt16BE(2 + EXIF.length + body.length, 2)
  return Buffer.concat([head, Buffer.from(EXIF, 'binary'), body])
}

function stripJpegMetadata(buf) {
  const parts = [buf.subarray(0, 2)]
  let at = 2
  let orientation = 1
  // Image data (SOS, 0xDA) se pehle ke segments ek-ek karke
  while (at + 4 <= buf.length && buf[at] === 0xff && buf[at + 1] !== 0xda) {
    const end = at + 2 + buf.readUInt16BE(at + 2)
    const segment = buf.subarray(at, end)
    if (buf[at + 1] !== 0xe1) parts.push(segment) // APP1 = EXIF / XMP
    else if (segment.toString('binary', 4, 10) === EXIF) {
      try {
        orientation = orientationOf(segment)
      } catch {
        orientation = 1
      }
    }
    at = end
  }
  if (orientation > 1 && orientation <= 8) parts.splice(1, 0, orientationSegment(orientation))
  parts.push(buf.subarray(at))
  return Buffer.concat(parts)
}

module.exports = { stripJpegMetadata }
