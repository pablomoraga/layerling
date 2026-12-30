/*
 * [mis-mejoras] Keyestudio boards and sensors, true to size, in the frame of lib/sbcBoards.ts (x along the long
 * edge, y from the front edge, mm). They live in their own file so that an update of layerling never meets them.
 *
 * Where the numbers come from (wiki.keyestudio.com and docs.keyestudio.com, December 2026):
 * - ESP32 PLUS (KS5016): 69 x 54 x 14.5 mm and 25.5 g as Keyestudio gives them. Its outline and holes are the Arduino
 *   UNO's (checked on the product photo, taken square from above); the parts are read off that photo.
 * - ESP32 Core Board (KS0413): 55 x 26 x 13 mm, 9.3 g; places read off Keyestudio's pin diagram, whose 19 pins 2.54 mm
 *   apart give the scale. The pins hang under the board and are drawn: a case needs room for them.
 * - REV4 (KS0341A): 75 x 54 x 15 mm, 27 g; the UNO's outline, holes and headers, its own parts off the photo.
 * - MEGA 2560 R3 (KS0498): the Arduino MEGA's own geometry, which its photo matches. No weight is given.
 * - NANO PLUS (KS0547): Keyestudio writes 45 x 18 mm; its pins, 2.54 mm apart, give the Arduino Nano's 43.18 x 17.78 mm
 *   board, so that is what is drawn. Total height with pins 18 mm.
 * - The 30 x 20 mm sensors: from Keyestudio's dimensioned drawing of the ENS160 (KS0566): 30.0 x 20.0 mm, a 3.2 mm hole
 *   21.1 mm from the end away from the pins, round notches beside it. BMP280, MPU6050, ADXL345 and CCS811 read off
 *   photos taken square from above (the BMP280's hole is 18.2 mm from the end); the others from photos at an angle and
 *   Keyestudio's wiring diagrams.
 * - DHT22 (KS0430): 43 x 26 x 9 mm with its pins, 5.9 g. Ultrasonic SR01 V3 (KS0504, KS0511): 49 x 22 x 19 mm, 9.2 g.
 * - GPS NEO-7M (KS0319): 26 x 53 mm over the antenna socket and the pins, 3 mm holes (Keyestudio's drawing).
 * - OLED 0.96" (KS0271): no size is given; the usual 27.3 x 27.8 mm module.
 * Heights of parts are `estimated` everywhere but where a total height is given.
 */
import type { SbcBoard, SbcOutlinePiece, SbcPart } from "@/lib/sbcBoards";
import type { SbcBoardSettings, WorkplaneShape } from "@/types/layerling";

export const KEYESTUDIO_ORDER = [
  "ksEsp32Plus", "ksEsp32Core", "ksRev4", "ksMega", "ksNanoPlus",
  "ksBmp280", "ksBmp180", "ksMpu6050", "ksAdxl345", "ksDht11", "ksDht22", "ksSht31", "ksDs18b20", "ksCcs811", "ksEns160",
  "ksPhotocell", "ksBuzzer", "ksUltrasonic", "ksGps", "ksOled",
] as const;
export type KeyestudioBoardType = (typeof KEYESTUDIO_ORDER)[number];

type Entry = {
  group: "boards" | "sensors";
  /** Keyestudio's product number. */
  ref: string;
  massG: number;
  /** The mass is Keyestudio's own; otherwise it is an estimate. */
  weighed?: boolean;
  es: string;
  en: string;
  /** Sockets at opposite ends: it does not go down into a tight box. */
  bothEnds?: boolean;
};

/** What the electronics panel says about each one. */
export const KEYESTUDIO_INFO: Record<KeyestudioBoardType, Entry> = {
  ksEsp32Plus: { group: "boards", ref: "KS5016", massG: 25.5, weighed: true, es: "wifi y Bluetooth, forma de UNO", en: "Wi-Fi and Bluetooth, UNO shape" },
  ksEsp32Core: { group: "boards", ref: "KS0413", massG: 9.3, weighed: true, es: "ESP32 estrecha, buena para CanSat", en: "narrow ESP32, good for a CanSat" },
  ksRev4: { group: "boards", ref: "KS0341A", massG: 27, weighed: true, es: "compatible con Arduino UNO", en: "works as an Arduino UNO" },
  ksMega: { group: "boards", ref: "KS0498", massG: 34, es: "compatible con Arduino MEGA", en: "works as an Arduino MEGA" },
  ksNanoPlus: { group: "boards", ref: "KS0547", massG: 7, es: "Nano con USB-C, cabe en la lata", en: "Nano with USB-C, fits the can" },
  ksBmp280: { group: "sensors", ref: "KS0405", massG: 3, es: "presión, temperatura y altitud", en: "pressure, temperature and altitude" },
  ksBmp180: { group: "sensors", ref: "KS0054", massG: 3, es: "presión y temperatura", en: "pressure and temperature" },
  ksMpu6050: { group: "sensors", ref: "KS0170", massG: 3, es: "acelerómetro y giroscopio", en: "accelerometer and gyroscope" },
  ksAdxl345: { group: "sensors", ref: "KS0012", massG: 3, es: "acelerómetro de tres ejes", en: "three-axis accelerometer" },
  ksDht11: { group: "sensors", ref: "KS0034", massG: 4, es: "temperatura y humedad", en: "temperature and humidity" },
  ksDht22: { group: "sensors", ref: "KS0430", massG: 5.9, weighed: true, es: "temperatura y humedad, más preciso", en: "temperature and humidity, more exact" },
  ksSht31: { group: "sensors", ref: "KS0348", massG: 3, es: "temperatura y humedad por I2C", en: "temperature and humidity over I2C" },
  ksDs18b20: { group: "sensors", ref: "KS0023", massG: 3, es: "temperatura", en: "temperature" },
  ksCcs811: { group: "sensors", ref: "KS0457", massG: 3, es: "CO₂ equivalente y calidad del aire", en: "equivalent CO₂ and air quality" },
  ksEns160: { group: "sensors", ref: "KS0566", massG: 3, es: "calidad del aire", en: "air quality" },
  ksPhotocell: { group: "sensors", ref: "KS0028", massG: 3, es: "luz", en: "light" },
  ksBuzzer: { group: "sensors", ref: "KS0019", massG: 4, es: "zumbador para encontrar el CanSat", en: "buzzer to find the CanSat" },
  ksUltrasonic: { group: "sensors", ref: "KS0504", massG: 9.2, weighed: true, es: "distancia por ultrasonidos", en: "ultrasonic distance" },
  ksGps: { group: "sensors", ref: "KS0319", massG: 12, bothEnds: true, es: "posición, con toma de antena", en: "position, with an antenna socket" },
  ksOled: { group: "sensors", ref: "KS0271", massG: 5, es: "pantalla de 0,96 pulgadas", en: "0.96 inch display" },
};

export const isKeyestudioBoard = (board: unknown): board is KeyestudioBoardType => KEYESTUDIO_ORDER.includes(board as KeyestudioBoardType);

const BLACK = "#1a1a1a";
const est = true;
/** Keyestudio's pin strips are yellow. */
const YELLOW = "#f2c81e";
const yellow = (part: SbcPart): SbcPart => (part.kind === "header" ? { ...part, tint: YELLOW } : part);

/** A round notch in a long edge, as three turned boxes (a twelve-sided bite, 5 mm wide and 1.9 mm deep). */
const notch = (x: number, y: number): SbcOutlinePiece[] => [0, 30, 60].map((turn) => ({ x, y, width: 5.1, depth: 5.1, turn }));
const notches = (x: number, depth: number) => ({ add: [], cut: [...notch(x, -0.7), ...notch(x, depth + 0.7)] });

/** The angled pins at a sensor's right end: the yellow strip on the board and the pins out past its edge. */
function angledPins(count: number, width: number, depth: number, reach = 6): SbcPart[] {
  const half = Math.min(depth / 2, count * 1.27);
  return [
    { name: "pin strip", x0: width - 2.8, x1: width - 0.3, y0: depth / 2 - half, y1: depth / 2 + half, height: 2.5, kind: "header", tint: YELLOW, estimated: est },
    { name: "pins", x0: width - 0.3, x1: width + reach, y0: depth / 2 - half + 0.3, y1: depth / 2 + half - 0.3, height: 2.5, kind: "connector", pinRow: count, estimated: est },
  ];
}

/** The 30 x 20 mm sensor board, what is on it given as [name, x0, x1, y0, y1, height, round, colour]. */
function sensor(type: KeyestudioBoardType, name: string, pins: number, on: Array<[string, number, number, number, number, number, boolean?, string?]>, more: Partial<SbcBoard> = {}): SbcBoard {
  const { width = 30, depth = 20 } = more;
  return {
    type,
    name: `Keyestudio ${name}`,
    width,
    depth,
    thickness: 1.6,
    cornerRadius: 1,
    holeDiameter: 3.2,
    holes: [[21.1, 10]],
    outline: notches(21.1, depth),
    color: BLACK,
    estimated: ["thickness", "cornerRadius"],
    parts: [
      ...on.map(([part, x0, x1, y0, y1, height, round, tint]): SbcPart => ({ name: part, x0, x1, y0, y1, height, kind: "chip", estimated: est, ...(round ? { round } : {}), ...(tint ? { tint } : {}) })),
      ...angledPins(pins, width, depth),
    ],
    ...more,
  };
}

/** Every Keyestudio board; the UNO and the MEGA lend their outline, holes and headers. */
export function keyestudioBoards(uno: SbcBoard, mega: SbcBoard): Record<KeyestudioBoardType, SbcBoard> {
  const unoPart = (name: string) => uno.parts.find((part) => part.name === name)!;
  const headers = uno.parts.filter((part) => part.name.startsWith("header ("));
  const male = (name: string, x0: number, y0: number, columns: number, rows: number): SbcPart => ({
    name, x0, x1: x0 + columns * 2.54, y0, y1: y0 + rows * 2.54, height: 8.5, kind: "header",
    pins: columns >= rows ? [columns, rows] : [rows, columns], estimated: est,
  });
  const boards: Record<KeyestudioBoardType, SbcBoard> = {
    ksEsp32Plus: {
      ...uno,
      type: "ksEsp32Plus",
      name: "Keyestudio ESP32 PLUS",
      color: BLACK,
      parts: [
        { name: "USB-C", x0: -0.5, x1: 7, y0: 36, y1: 44.94, height: 3.26, kind: "connector", profile: "usbC", estimated: est },
        { name: "power jack", x0: -2.6, x1: 11.7, y0: 6.5, y1: 15.7, height: 11, kind: "connector", tint: YELLOW, estimated: est },
        { name: "RESET button", x0: 2.5, x1: 8.5, y0: 46.5, y1: 52.5, height: 4.3, kind: "button", estimated: est },
        ...headers,
        male("pins (digital, left)", 27.2, 38.8, 6, 3),
        male("pins (digital, right)", 44.4, 38.8, 6, 3),
        male("pins (serial)", 62.4, 37, 1, 4),
        male("pins (I2C)", 28.5, 27.5, 4, 3),
        male("pins (analog)", 28.5, 8.7, 3, 6),
        // The ESP32-WROOM-32: 18 x 25.5 x 3.1 mm (Espressif's datasheet), its antenna at the board's right edge.
        { name: "ESP32-WROOM-32", x0: 43, x1: 68.5, y0: 12.5, y1: 30.5, height: 3.1, kind: "shield" },
        { name: "USB chip", x0: 10.7, x1: 16.7, y0: 35.5, y1: 45.4, height: 1.7, kind: "chip", estimated: est },
        { name: "coil", x0: 12.2, x1: 18.2, y0: 21.6, y1: 27.6, height: 3, kind: "chip", estimated: est },
        { name: "voltage regulator", x0: 15.9, x1: 22.1, y0: 6.2, y1: 12.7, height: 1.8, kind: "chip", estimated: est },
      ],
    },
    ksEsp32Core: {
      type: "ksEsp32Core",
      name: "Keyestudio ESP32 Core Board",
      width: 53.6,
      depth: 26,
      thickness: 1.6,
      cornerRadius: 0.5,
      holeDiameter: 1.8,
      holes: [[1.4, 1.4], [52.2, 1.4], [1.4, 24.6], [52.2, 24.6]],
      color: BLACK,
      estimated: ["thickness", "cornerRadius", "holeDiameter"],
      parts: [
        { name: "micro-USB", x0: -0.7, x1: 5, y0: 9.25, y1: 16.75, height: 2.7, kind: "connector", profile: "microUsb", estimated: est },
        { name: "EN button", x0: 1, x1: 5.8, y0: 19.9, y1: 22.8, height: 2, kind: "button", estimated: est },
        { name: "Boot button", x0: 1, x1: 5.8, y0: 3.2, y1: 6.1, height: 2, kind: "button", estimated: est },
        { name: "USB chip (CP2102)", x0: 9.5, x1: 14.5, y0: 8.7, y1: 13.7, height: 0.9, kind: "chip", estimated: est },
        { name: "voltage regulator", x0: 18.3, x1: 24.2, y0: 7.7, y1: 16.2, height: 1.8, kind: "chip", estimated: est },
        { name: "ESP32-WROOM-32", x0: 28.8, x1: 54.3, y0: 4.1, y1: 22.1, height: 3.1, kind: "shield" },
        // 13 mm in all: 3.1 above the board, 1.6 the board, 8.3 the pins under it.
        { name: "pins (front)", x0: 2.4, x1: 50.66, y0: 0.11, y1: 2.65, height: 8.3, kind: "header", underside: true },
        { name: "pins (back)", x0: 2.4, x1: 50.66, y0: 23.35, y1: 25.89, height: 8.3, kind: "header", underside: true },
      ],
    },
    ksRev4: {
      ...uno,
      type: "ksRev4",
      name: "Keyestudio REV4",
      color: BLACK,
      parts: [
        unoPart("USB-B"),
        { name: "power jack", x0: -4.6, x1: 11.68, y0: 3.3, y1: 12.29, height: 11, kind: "connector", estimated: est },
        ...headers,
        unoPart("ICSP header"),
        unoPart("ICSP header (USB chip)"),
        unoPart("ATmega328P (in its socket)"),
        unoPart("ATmega16U2"),
        unoPart("RESET button"),
        { name: "coil", x0: 10.8, x1: 17.8, y0: 12.9, y1: 19.9, height: 4, kind: "chip", estimated: est },
        { name: "voltage regulator", x0: 11, x1: 17, y0: 20.7, y1: 25.7, height: 1.7, kind: "chip", estimated: est },
      ],
    },
    ksMega: { ...mega, type: "ksMega", name: "Keyestudio MEGA 2560 R3", color: BLACK },
    ksNanoPlus: {
      type: "ksNanoPlus",
      name: "Keyestudio NANO PLUS",
      width: 43.18,
      depth: 17.78,
      thickness: 1.6,
      cornerRadius: 0,
      holeDiameter: 1.65,
      holes: [[1.27, 1.27], [41.91, 1.27], [1.27, 16.51], [41.91, 16.51]],
      color: BLACK,
      estimated: ["thickness", "holeDiameter"],
      parts: [
        { name: "USB-C", x0: -1, x1: 7, y0: 4.42, y1: 13.36, height: 3.26, kind: "connector", profile: "usbC", estimated: est },
        { name: "ATmega328P", x0: 11.8, x1: 18.8, y0: 5.4, y1: 12.4, height: 1, kind: "chip", estimated: est },
        { name: "RESET button", x0: 23.4, x1: 27, y0: 5.6, y1: 12.2, height: 2.5, kind: "button", estimated: est },
        { name: "ICSP header", x0: 37, x1: 42.08, y0: 5.08, y1: 12.7, height: 8.5, kind: "header", pins: [3, 2], estimated: est },
        // 18 mm in all, the ICSP pins and the pins under the board included.
        { name: "pins (front)", x0: 2.54, x1: 40.64, y0: 0.05, y1: 2.5, height: 7.9, kind: "header", underside: true, estimated: est },
        { name: "pins (back)", x0: 2.54, x1: 40.64, y0: 15.28, y1: 17.73, height: 7.9, kind: "header", underside: true, estimated: est },
      ],
    },
    ksBmp280: sensor("ksBmp280", "BMP280", 6, [["BMP280", 3, 5.5, 7.6, 9.8, 0.95], ["voltage regulator", 11.5, 14.4, 8.4, 10.3, 1.1]], { holes: [[18.2, 10]] }),
    ksBmp180: sensor("ksBmp180", "BMP180", 4, [["BMP180", 13.6, 17.4, 14.2, 17.8, 0.93]]),
    ksMpu6050: sensor("ksMpu6050", "MPU6050", 8, [["MPU6050", 9.2, 13.2, 7.5, 11.5, 0.9]]),
    ksAdxl345: sensor("ksAdxl345", "ADXL345", 5, [["ADXL345", 10, 13, 6.5, 11.5, 1]]),
    ksDht11: sensor("ksDht11", "DHT11", 3, [["DHT11", 0.8, 16.3, 4, 16, 6, false, "#2f8fd0"]], { holes: [[26.3, 3], [26.3, 17]], outline: notches(20.6, 20) }),
    // 43 x 26 mm with the pins (6 mm of them past the edge), 9 mm high.
    ksDht22: sensor("ksDht22", "DHT22", 3, [["DHT22", 1.2, 26.3, 5.4, 20.5, 7.4, false, "#eceae4"]], { width: 37, depth: 26, holes: [[33.3, 3.4], [33.3, 22.6]], outline: notches(28, 26) }),
    ksSht31: sensor("ksSht31", "SHT31", 5, [["SHT31", 3.5, 6, 8.75, 11.25, 0.9]]),
    ksDs18b20: sensor("ksDs18b20", "DS18B20", 3, [["DS18B20", 6.4, 11, 7.5, 12.5, 4]]),
    ksCcs811: sensor("ksCcs811", "CCS811", 7, [["CCS811", 7.6, 11.6, 8.5, 11.2, 1.1]]),
    ksEns160: sensor("ksEns160", "ENS160", 5, [["ENS160", 3.4, 6.4, 7.8, 10.8, 0.9]]),
    ksPhotocell: sensor("ksPhotocell", "LDR", 3, [["photocell", 4, 9, 7.5, 12.5, 3, true, "#c4682f"]]),
    ksBuzzer: sensor("ksBuzzer", "Buzzer", 3, [["buzzer", 1, 13, 4, 16, 9.5, true]]),
    ksUltrasonic: {
      type: "ksUltrasonic",
      name: "Keyestudio SR01",
      width: 49,
      depth: 22,
      thickness: 1.6,
      cornerRadius: 1.5,
      holeDiameter: 3.2,
      holes: [[2.9, 3.2], [46.1, 3.2], [2.9, 18.8], [46.1, 18.8]],
      color: BLACK,
      estimated: ["thickness", "cornerRadius", "holeDiameter"],
      parts: [
        { name: "transmitter", x0: 3.4, x1: 19.8, y0: 4.2, y1: 20.6, height: 12.5, kind: "shield", round: true, lens: true, estimated: est },
        { name: "receiver", x0: 29.4, x1: 45.8, y0: 4.2, y1: 20.6, height: 12.5, kind: "shield", round: true, lens: true, estimated: est },
        { name: "pins", x0: 19.8, x1: 28.9, y0: -5, y1: 3, height: 2.5, kind: "connector", pinRow: 4, estimated: est },
      ],
    },
    ksGps: {
      type: "ksGps",
      name: "Keyestudio GPS NEO-7M",
      width: 38.3,
      depth: 26,
      thickness: 1.6,
      cornerRadius: 0.5,
      holeDiameter: 3,
      holes: [[35.8, 2.5], [35.8, 23.5]],
      color: BLACK,
      estimated: ["thickness", "cornerRadius"],
      parts: [
        { name: "antenna socket (SMA)", x0: -8.5, x1: 7.2, y0: 0.9, y1: 7.3, height: 6.4, kind: "connector", estimated: est },
        { name: "micro-USB", x0: -1.5, x1: 5.2, y0: 10.4, y1: 17.9, height: 2.7, kind: "connector", profile: "microUsb", estimated: est },
        { name: "backup cell", x0: 0.6, x1: 5.4, y0: 20, y1: 24.8, height: 2, kind: "chip", round: true, estimated: est },
        // u-blox NEO-7M: 12.2 x 16 x 2.4 mm.
        { name: "NEO-7M", x0: 20.3, x1: 32.5, y0: 6.1, y1: 22.1, height: 2.4, kind: "shield" },
        ...angledPins(5, 38.3, 26),
      ],
    },
    ksOled: {
      type: "ksOled",
      name: "Keyestudio OLED 0.96\"",
      width: 27.3,
      depth: 27.8,
      thickness: 1.2,
      cornerRadius: 1.5,
      holeDiameter: 2.2,
      holes: [[2.4, 2.3], [24.9, 2.3], [2.4, 25.5], [24.9, 25.5]],
      color: BLACK,
      estimated: ["thickness", "cornerRadius", "holeDiameter"],
      parts: [
        { name: "screen", x0: 0.3, x1: 27, y0: 4.6, y1: 23.9, height: 1.6, kind: "chip", lens: true, estimated: est },
        { name: "pins", x0: 8.57, x1: 18.73, y0: 0.5, y1: 3.04, height: 8.5, kind: "header", underside: true, estimated: est },
      ],
    },
  };
  for (const id of KEYESTUDIO_ORDER) boards[id] = { ...boards[id], parts: boards[id].parts.map(yellow) };
  return boards;
}

/** A bought part, not printed: a board, or a body with a mass given for it. */
export const hasOwnMass = (shape: WorkplaneShape) => Boolean(shape.sbcBoard) || shape.massG !== undefined;
export const ownMassG = (shape: WorkplaneShape) => shape.massG ?? (isKeyestudioBoard(shape.sbcBoard?.board) ? KEYESTUDIO_INFO[shape.sbcBoard.board].massG : 0);

/** The boards in a design and what they weigh. Openings cut from a board (holes) weigh nothing. */
export function electronicsMass(shapes: readonly WorkplaneShape[]) {
  const total = { massG: 0, count: 0, unknown: 0, estimated: false };
  const visit = (shape: WorkplaneShape) => {
    if (shape.hole) return;
    if (shape.massG !== undefined) {
      total.count += 1;
      total.massG += shape.massG;
      return;
    }
    const board = shape.sbcBoard?.board;
    if (!board) return void shape.groupedShapes?.forEach(visit);
    total.count += 1;
    if (!isKeyestudioBoard(board)) {
      total.unknown += 1;
      return;
    }
    total.massG += KEYESTUDIO_INFO[board].massG;
    if (!KEYESTUDIO_INFO[board].weighed) total.estimated = true;
  };
  shapes.forEach(visit);
  return total;
}

/*
 * The design file: the original layerling refuses a file with a board it does not know. A Keyestudio board is
 * therefore written under a key of its own, which the original ignores: there it opens as a plain group, here as a board.
 */
const FILE_KEY = "misMejorasBoard";
export function boardToFile(definition: Record<string, unknown>) {
  const settings = definition.sbcBoard as SbcBoardSettings | undefined;
  if (!isKeyestudioBoard(settings?.board)) return;
  definition[FILE_KEY] = settings;
  delete definition.sbcBoard;
}
export function boardFromFile(definition: Record<string, unknown>, normalize: (input: unknown) => SbcBoardSettings | null) {
  if (definition[FILE_KEY] === undefined) return;
  const settings = normalize(definition[FILE_KEY]);
  if (settings) definition.sbcBoard = settings;
  delete definition[FILE_KEY];
}
