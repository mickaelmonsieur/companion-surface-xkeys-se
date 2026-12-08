/**
 * HID protocol of the legacy X-keys SE keypads (software mode).
 *
 * Verified on an X-keys Professional SE (PID 0x0291) on macOS, December 2026.
 * See https://github.com/mickaelmonsieur/xkeys-se for the full notes.
 *
 * Input report: 11 bytes, no report id.
 *   - bytes 0-8: one byte per column (left to right), bits 0-6 = rows (top to bottom)
 *   - byte 10 bit 4: side switch, 1 = normal position, 0 = program position
 *
 * Output report: 9 bytes, byte 0 = report id (0), byte 8 = LED bitmap
 *   (0x40 = green, 0x80 = red).
 */

/** P.I. Engineering vendor id */
export const PI_VENDOR_ID = 0x05f3

/** HID usage page of the SE interface in software mode (Consumer) */
export const SE_USAGE_PAGE = 0x000c

export const INPUT_REPORT_LENGTH = 11
export const OUTPUT_REPORT_LENGTH = 9

export const LED_GREEN = 0x40
export const LED_RED = 0x80

const SIDE_SWITCH_BYTE = 10
const SIDE_SWITCH_MASK = 0x10

export interface SeModel {
	productId: number
	/** Model name, as printed by P.I. Engineering */
	name: string
	/** Short slug used in the surface id */
	slug: string
	/** Number of keys in each row, top to bottom. Row r is bit r, column c is byte c. */
	rows: readonly number[]
}

export const SE_MODELS: readonly SeModel[] = [
	{
		productId: 0x0291,
		name: 'Professional SE',
		slug: 'professional-se',
		// 2 rows of 9 keys, then 5 rows of 8 keys (58 keys)
		rows: [9, 9, 8, 8, 8, 8, 8],
	},
]

export function findModel(productId: number): SeModel | undefined {
	return SE_MODELS.find((m) => m.productId === productId)
}

/** Control id of a key, as used in the Companion surface layout: "row/column", 0-based */
export function controlId(row: number, column: number): string {
	return `${row}/${column}`
}

export interface KeyPosition {
	row: number
	column: number
}

/** All the physical keys of a model, in reading order */
export function modelKeys(model: SeModel): KeyPosition[] {
	const keys: KeyPosition[] = []
	model.rows.forEach((count, row) => {
		for (let column = 0; column < count; column++) keys.push({ row, column })
	})
	return keys
}

export interface SeState {
	/** Control ids of the keys currently held down */
	pressed: Set<string>
	/** true when the side switch is in the program position */
	programSwitch: boolean
}

/**
 * Decode an input report. Returns null if the report is too short to be an SE report.
 * Bits that do not match a physical key of the model are ignored.
 */
export function decodeReport(model: SeModel, data: Uint8Array): SeState | null {
	if (data.length < INPUT_REPORT_LENGTH) return null

	const pressed = new Set<string>()
	model.rows.forEach((count, row) => {
		for (let column = 0; column < count; column++) {
			if (data[column] & (1 << row)) pressed.add(controlId(row, column))
		}
	})

	return {
		pressed,
		programSwitch: (data[SIDE_SWITCH_BYTE] & SIDE_SWITCH_MASK) === 0,
	}
}

/** Build the output report that sets the two indicator LEDs */
export function encodeLeds(green: boolean, red: boolean): number[] {
	const report = new Array<number>(OUTPUT_REPORT_LENGTH).fill(0)
	report[8] = (green ? LED_GREEN : 0) | (red ? LED_RED : 0)
	return report
}

/**
 * Interpret a Companion variable value as an on/off LED state.
 * Off: undefined, null, false, 0, '', '0', 'false', 'off', 'no', and '$NA', which
 * Companion sends when the expression is empty or invalid. Anything else is on.
 */
export function isTruthy(value: unknown): boolean {
	if (value === undefined || value === null) return false
	if (typeof value === 'boolean') return value
	if (typeof value === 'number') return value !== 0 && !Number.isNaN(value)
	if (typeof value !== 'string') return true
	const str = value.trim().toLowerCase()
	if (str !== '' && !Number.isNaN(Number(str))) return Number(str) !== 0
	return !(str === '' || str === 'false' || str === 'off' || str === 'no' || str === '$na')
}
