/**
 * Minimal store-only ZIP writer (no compression, no dependencies).
 * Enough for a portable export: images are already compressed, and the
 * text files are small compared with them.
 */

export interface ZipEntry {
  path: string;
  data: Uint8Array;
}

export function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    crc ^= data[i];
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

class ByteSink {
  private chunks: Uint8Array[] = [];
  private total = 0;

  get size() {
    return this.total;
  }

  push(bytes: Uint8Array) {
    this.chunks.push(bytes);
    this.total += bytes.length;
  }

  u16(value: number) {
    this.push(new Uint8Array([value & 0xff, (value >>> 8) & 0xff]));
  }

  u32(value: number) {
    this.push(
      new Uint8Array([
        value & 0xff,
        (value >>> 8) & 0xff,
        (value >>> 16) & 0xff,
        (value >>> 24) & 0xff,
      ]),
    );
  }

  text(value: string) {
    this.push(new TextEncoder().encode(value));
  }

  finish(): Uint8Array {
    const output = new Uint8Array(this.total);
    let offset = 0;
    for (const chunk of this.chunks) {
      output.set(chunk, offset);
      offset += chunk.length;
    }
    return output;
  }
}

export function createZip(entries: ZipEntry[]): Uint8Array {
  const files = entries.map((entry) => {
    const name = new TextEncoder().encode(entry.path.replace(/\\/g, '/'));
    return { ...entry, name, crc: crc32(entry.data) };
  });

  const local = new ByteSink();
  const central = new ByteSink();
  const offsets: number[] = [];

  for (const file of files) {
    offsets.push(local.size);
    // Local file header
    local.u32(0x04034b50);
    local.u16(20); // version needed
    local.u16(0x0800); // UTF-8 filename
    local.u16(0); // store
    local.u16(0); // time
    local.u16(0); // date
    local.u32(file.crc);
    local.u32(file.data.length);
    local.u32(file.data.length);
    local.u16(file.name.length);
    local.u16(0); // extra length
    local.push(file.name);
    local.push(file.data);
  }

  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    central.u32(0x02014b50);
    central.u16(20); // version made by
    central.u16(20); // version needed
    central.u16(0x0800);
    central.u16(0);
    central.u16(0);
    central.u16(0);
    central.u32(file.crc);
    central.u32(file.data.length);
    central.u32(file.data.length);
    central.u16(file.name.length);
    central.u16(0); // extra
    central.u16(0); // comment
    central.u16(0); // disk
    central.u16(0); // internal attrs
    central.u32(0); // external attrs
    central.u32(offsets[index]);
    central.push(file.name);
  }

  const centralBytes = central.finish();
  const end = new ByteSink();
  end.u32(0x06054b50);
  end.u16(0);
  end.u16(0);
  end.u16(files.length);
  end.u16(files.length);
  end.u32(centralBytes.length);
  end.u32(local.size);
  end.u16(0);

  const endBytes = end.finish();
  const output = new Uint8Array(local.size + centralBytes.length + endBytes.length);
  output.set(local.finish(), 0);
  output.set(centralBytes, local.size);
  output.set(endBytes, local.size + centralBytes.length);
  return output;
}
