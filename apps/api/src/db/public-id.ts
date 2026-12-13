import { randomBytes } from "node:crypto";

// RFC 9562 UUIDv7 in network byte order. Random bits maintain uniqueness within a millisecond.
export function newPublicId(): Buffer {
  const bytes = randomBytes(16);
  bytes.writeUIntBE(Date.now(), 0, 6);
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return bytes;
}
