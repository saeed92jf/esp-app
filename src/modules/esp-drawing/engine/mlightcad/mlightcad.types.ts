export interface RawLibreDwgInstance {
  dwg_read_data(fileContent: string | ArrayBuffer, fileType: number): number | undefined;
  convert(data: number): RawDwgDatabase;
  dwg_free(data: number): void;
}

export interface RawDwgLayerEntry {
  name?: string;
  colorIndex?: number;
  off?: boolean;
  frozen?: boolean;
  lineType?: string;
  lineweight?: number;
}

export interface RawDwgBlockRecord {
  name?: string;
  entities?: RawDwgEntity[];
}

export interface RawDwgEntity {
  type?: string;
  handle?: string;
  layer?: string;
  colorIndex?: number;
  lineType?: string;
  lineweight?: number;
  isVisible?: boolean;
  startPoint?: { x: number; y: number; z?: number };
  endPoint?: { x: number; y: number; z?: number };
  center?: { x: number; y: number; z?: number };
  radius?: number;
  startAngle?: number;
  endAngle?: number;
  vertices?: Array<{ x: number; y: number; bulge?: number }>;
  flag?: number;
  closed?: boolean;
  text?: string;
  textHeight?: number;
  rotation?: number;
  halign?: number;
  valign?: number;
  name?: string;
  position?: { x: number; y: number; z?: number };
  xScale?: number;
  yScale?: number;
  measurement?: number;
  controlPoints?: Array<{ x: number; y: number }>;
  definitionPoint?: { x: number; y: number };
  textPoint?: { x: number; y: number };
}

export interface RawDwgDatabase {
  header?: {
    INSUNITS?: number;
  };
  tables?: {
    LAYER?: { entries?: RawDwgLayerEntry[] };
    BLOCK_RECORD?: { entries?: RawDwgBlockRecord[] };
  };
  entities?: RawDwgEntity[];
}
