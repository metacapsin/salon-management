"""Checks a new APK before it is published: same app, same signing key, higher version.
Usage:  python download-page/tools/verify-apk.py path/to/new.apk
Prints the values for release.json when every check passes."""
import hashlib, json, struct, sys, zipfile

PACKAGE = 'com.glamora.salon'
# Signing certificate and version code of the APK built on 2026-12-02 (build 802cd2ac).
CERT = '3988cb4d18af0cd4745e1c260f9a4f8d2292941a7f80171582b10b8a6e288015'
PREVIOUS_VERSION_CODE = 1


def prefixed(buf, at):
    size = struct.unpack_from('<I', buf, at)[0]
    return buf[at + 4:at + 4 + size], at + 4 + size


def certificates(data):
    eocd = data.rfind(b'PK\x05\x06')
    directory = struct.unpack_from('<I', data, eocd + 16)[0]
    if data[directory - 16:directory] != b'APK Sig Block 42':
        sys.exit('FAIL: no APK signature block found')
    pos = directory - struct.unpack_from('<Q', data, directory - 24)[0]
    found = set()
    while pos < directory - 24:
        size, kind = struct.unpack_from('<QI', data, pos)
        value = data[pos + 12:pos + 8 + size]
        pos += 8 + size
        if kind in (0x7109871A, 0xF05368C0):  # signature scheme v2, v3
            signer = prefixed(prefixed(value, 0)[0], 0)[0]
            signed = prefixed(signer, 0)[0]
            certs = prefixed(signed, prefixed(signed, 0)[1])[0]
            found.add(hashlib.sha256(prefixed(certs, 0)[0]).hexdigest())
    return found


def manifest(raw):
    strings, values, at = [], {}, 8
    while at < len(raw):
        kind, header, size = struct.unpack_from('<HHI', raw, at)
        if kind == 1:  # string pool
            count, _, flags, start = struct.unpack_from('<IIII', raw, at + 8)
            for i in range(count):
                q = at + start + struct.unpack_from('<I', raw, at + header + 4 * i)[0]
                if flags & 256:
                    q += 2 if raw[q] & 128 else 1
                    length = raw[q]
                    q += 1
                    if length & 128:
                        length = ((length & 127) << 8) | raw[q]
                        q += 1
                    strings.append(raw[q:q + length].decode('utf-8', 'replace'))
                else:
                    length = struct.unpack_from('<H', raw, q)[0]
                    strings.append(raw[q + 2:q + 2 + 2 * length].decode('utf-16le'))
        elif kind == 0x0102:  # start of an element
            for i in range(struct.unpack_from('<H', raw, at + 28)[0]):
                _, name, _, _, _, type_, value = struct.unpack_from('<IIIHBBI', raw, at + 36 + 20 * i)
                values.setdefault(strings[name], strings[value] if type_ == 3 else value)
        at += size
    return values


path = sys.argv[1]
with open(path, 'rb') as handle:
    data = handle.read()
with zipfile.ZipFile(path) as apk:
    info = manifest(apk.read('AndroidManifest.xml'))

checks = [
    ('package is ' + PACKAGE, info.get('package') == PACKAGE),
    ('signed with the same key', certificates(data) == {CERT}),
    (f'version code {info.get("versionCode")} is higher than {PREVIOUS_VERSION_CODE}', info.get('versionCode', 0) > PREVIOUS_VERSION_CODE),
    ('plain HTTP is turned off', not info.get('usesCleartextTraffic')),
]
for label, ok in checks:
    print('PASS' if ok else 'FAIL', label)
if not all(ok for _, ok in checks):
    sys.exit(1)
print(json.dumps({'version': info['versionName'], 'sizeBytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()}, indent=2))
