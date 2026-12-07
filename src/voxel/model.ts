export interface VoxelPaletteEntry {
  color: number;
  emissive?: boolean;
}

export interface PartDef {
  name: string;
  pivot: [number, number, number];
  offset: [number, number, number];
  layers: string[][];
}

export interface VoxelModelDef {
  id: string;
  voxelSize: number;
  palette: Record<string, VoxelPaletteEntry>;
  parts: PartDef[];
}

function parseVec3(text: string): [number, number, number] {
  const parts = text.split(/[,\s]+/).filter(Boolean);
  if (parts.length !== 3) {
    throw new Error(`Expected 3 numbers for vector, got: "${text}"`);
  }
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => Number.isNaN(n))) {
    throw new Error(`Invalid vector numbers: "${text}"`);
  }
  const a = nums[0] ?? 0;
  const b = nums[1] ?? 0;
  const c = nums[2] ?? 0;
  return [a, b, c];
}

function parseColor(text: string): number {
  const hex = text.replace('#', '').trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(hex)) {
    throw new Error(`Invalid color hex: "${text}"`);
  }
  return parseInt(hex, 16);
}

function parseLayerGrid(lines: string[]): string[] {
  const rows: string[] = [];
  let width: number | null = null;
  for (const raw of lines) {
    const row = raw.trim();
    if (row.length === 0) continue;
    if (width === null) {
      width = row.length;
    } else if (row.length !== width) {
      throw new Error(
        `Inconsistent layer row width: expected ${width}, got ${row.length} in row "${row}"`
      );
    }
    rows.push(row);
  }
  if (rows.length === 0) {
    throw new Error('Layer grid is empty');
  }
  return rows;
}

export function parseVoxelModel(text: string): VoxelModelDef {
  const rawLines = text.split(/\r?\n/);
  const lines: string[] = [];
  for (const raw of rawLines) {
    const trimmed = raw.trim();
    // Full-line comments only: '#' also begins hex colors, so never strip inline.
    if (trimmed.length === 0 || trimmed.startsWith('#') || trimmed.startsWith('//')) {
      continue;
    }
    lines.push(trimmed);
  }

  let idx = 0;
  const next = (label: string): string => {
    const line = lines[idx];
    if (line === undefined) {
      throw new Error(`Unexpected end of input: expected "${label}"`);
    }
    idx += 1;
    return line;
  };

  const idLine = next('id: <model-id>');
  const idMatch = idLine.match(/^id:\s+(\S+)/);
  const idCap = idMatch?.[1];
  if (idCap === undefined) {
    throw new Error(`Invalid id line: "${idLine}"`);
  }
  const id = idCap;

  const vsLine = next('voxelSize: <number>');
  const vsMatch = vsLine.match(/^voxelSize:\s+([\d.]+)/);
  const vsCap = vsMatch?.[1];
  if (vsCap === undefined) {
    throw new Error(`Invalid voxelSize line: "${vsLine}"`);
  }
  const voxelSize = Number(vsCap);
  if (!Number.isFinite(voxelSize) || voxelSize <= 0) {
    throw new Error(`voxelSize must be a positive number: ${voxelSize}`);
  }

  const paletteLine = next('palette:');
  if (paletteLine !== 'palette:') {
    throw new Error(`Expected "palette:", got "${paletteLine}"`);
  }
  const palette: Record<string, VoxelPaletteEntry> = {};
  while (idx < lines.length) {
    const peek = lines[idx];
    if (peek === undefined || peek.startsWith('part')) break;
    const pl = next('palette entry');
    const m = pl.match(/^(\S+)\s+(#[0-9A-Fa-f]{6})(?:\s+emissive)?$/i);
    const ch = m?.[1];
    const hex = m?.[2];
    if (ch === undefined || hex === undefined) {
      throw new Error(`Invalid palette entry: "${pl}"`);
    }
    if (palette[ch] !== undefined) {
      throw new Error(`Duplicate palette char: "${ch}"`);
    }
    palette[ch] = {
      color: parseColor(hex),
      emissive: /\bemissive\b/i.test(pl),
    };
  }
  if (Object.keys(palette).length === 0) {
    throw new Error('Palette must define at least one color');
  }

  const parts: PartDef[] = [];
  while (idx < lines.length) {
    const partLine = next('part <name>...');
    if (!partLine.startsWith('part')) {
      throw new Error(`Expected "part <name>...", got "${partLine}"`);
    }
    const pm = partLine.match(/^part\s+(\S+)\s+pivot\s+([\d.\s,\-]+)\s+offset\s+([\d.\s,\-]+)/i);
    const name = pm?.[1];
    const pivotText = pm?.[2];
    const offsetText = pm?.[3];
    if (name === undefined || pivotText === undefined || offsetText === undefined) {
      throw new Error(`Invalid part declaration: "${partLine}"`);
    }
    const pivot = parseVec3(pivotText);
    const offset = parseVec3(offsetText);

    const layers: string[][] = [];
    while (idx < lines.length) {
      const peek = lines[idx];
      if (peek === undefined || peek.startsWith('part')) break;
      if (peek === '---') {
        idx += 1;
        continue;
      }
      if (peek === 'layer') {
        idx += 1;
        const layerLines: string[] = [];
        while (idx < lines.length) {
          const row = lines[idx];
          if (row === undefined || row === '---' || row.startsWith('part')) break;
          layerLines.push(row);
          idx += 1;
        }
        layers.push(parseLayerGrid(layerLines));
      } else {
        layers.push(parseLayerGrid([peek]));
        idx += 1;
      }
    }
    if (layers.length === 0) {
      throw new Error(`Part "${name}" has no layers`);
    }
    parts.push({ name, pivot, offset, layers });
  }
  if (parts.length === 0) {
    throw new Error('Model must define at least one part');
  }

  for (const part of parts) {
    for (const layer of part.layers) {
      for (const row of layer) {
        for (const ch of row) {
          if (ch !== '.' && palette[ch] === undefined) {
            throw new Error(`Undefined palette char "${ch}" in part "${part.name}"`);
          }
        }
      }
    }
  }

  return { id, voxelSize, palette, parts };
}
