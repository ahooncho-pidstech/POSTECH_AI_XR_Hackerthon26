# WOFF(1) → TTF/OTF 변환 (표준 라이브러리만). make_font.js가 STIX Two를 MSDF로 만들 때 쓴다.
import struct, sys, zlib
def convert(src, dst):
    d = open(src, 'rb').read()
    sig, flavor, length, n = struct.unpack('>4sIIH', d[:14])
    assert sig == b'wOFF', 'WOFF 1 파일이 아님'
    tabs = [struct.unpack('>4sIIII', d[44 + i * 20:64 + i * 20]) for i in range(n)]
    es = 1; sel = 0
    while es * 2 <= n: es *= 2; sel += 1
    out = bytearray(struct.pack('>IHHHH', flavor, n, es * 16, sel, n * 16 - es * 16))
    off = 12 + 16 * n; body = bytearray(); recs = []
    for tag, o, clen, olen, ck in sorted(tabs):
        data = d[o:o + clen]; data = zlib.decompress(data) if clen < olen else data
        recs.append(struct.pack('>4sIII', tag, ck, off + len(body), olen))
        body += data + b'\0' * ((4 - olen % 4) % 4)
    open(dst, 'wb').write(bytes(out) + b''.join(recs) + bytes(body))
if __name__ == '__main__': convert(sys.argv[1], sys.argv[2])
