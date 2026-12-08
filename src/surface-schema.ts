import type {
	SomeCompanionInputField,
	SurfaceInputVariable,
	SurfaceOutputVariable,
	SurfaceSchemaLayoutDefinition,
} from '@companion-surface/base'
import { controlId, modelKeys, type SeModel } from './protocol.js'

export function createSurfaceSchema(model: SeModel): SurfaceSchemaLayoutDefinition {
	const surfaceLayout: SurfaceSchemaLayoutDefinition = {
		stylePresets: {
			// SE keys have no backlight: nothing to draw
			default: {},
		},
		controls: {},
	}

	for (const { row, column } of modelKeys(model)) {
		surfaceLayout.controls[controlId(row, column)] = { row, column }
	}

	return surfaceLayout
}

export const VAR_PROGRAM_SWITCH = 'programSwitchVariable'
export const VAR_GREEN_LED = 'greenLedVariable'
export const VAR_RED_LED = 'redLedVariable'

export function createTransferVariables(): Array<SurfaceInputVariable | SurfaceOutputVariable> {
	return [
		{
			type: 'input',
			id: VAR_PROGRAM_SWITCH,
			name: 'Variable to store the side switch position to',
			description: 'true when the side switch is in the program position, false in the normal position.',
		},
		{
			type: 'output',
			id: VAR_GREEN_LED,
			name: 'Green LED expression',
			description: 'The green LED is on while this expression is true or non-zero, e.g. $(custom:on_air)',
		},
		{
			type: 'output',
			id: VAR_RED_LED,
			name: 'Red LED expression',
			description: 'The red LED is on while this expression is true or non-zero, e.g. $(custom:on_air)',
		},
	]
}

export const CONFIG_PRESS_LED = 'press_led'

export type PressLed = 'none' | 'green' | 'red'

export function createConfigFields(): SomeCompanionInputField[] {
	return [
		{
			id: CONFIG_PRESS_LED,
			type: 'dropdown',
			label: 'Light an LED while a key is held',
			choices: [
				{ id: 'none', label: 'No' },
				{ id: 'green', label: 'Green LED' },
				{ id: 'red', label: 'Red LED' },
			],
			default: 'none',
		},
	]
}
