import {
	type CardGenerator,
	type HostCapabilities,
	type SurfaceDrawProps,
	type SurfaceContext,
	type SurfaceInstance,
	type ModuleLogger,
	createModuleLogger,
} from '@companion-surface/base'
import type { HIDAsync } from 'node-hid'
import { decodeReport, encodeLeds, isTruthy, type SeModel } from './protocol.js'
import { CONFIG_PRESS_LED, VAR_GREEN_LED, VAR_PROGRAM_SWITCH, VAR_RED_LED, type PressLed } from './surface-schema.js'

export class XKeysSeWrapper implements SurfaceInstance {
	readonly #logger: ModuleLogger
	readonly #device: HIDAsync
	readonly #model: SeModel
	readonly #surfaceId: string
	readonly #context: SurfaceContext

	/** Keys currently held down, by control id */
	#pressed = new Set<string>()
	#programSwitch: boolean | undefined

	#pressLed: PressLed = 'none'
	#greenFromVariable = false
	#redFromVariable = false

	/** Last LED bitmap written to the device, to skip redundant writes */
	#lastLeds: number | undefined
	/** Writes are serialised: node-hid does not queue them */
	#writeQueue: Promise<void> = Promise.resolve()
	#closed = false

	public get surfaceId(): string {
		return this.#surfaceId
	}
	public get productName(): string {
		return `X-keys ${this.#model.name}`
	}

	public constructor(surfaceId: string, device: HIDAsync, model: SeModel, context: SurfaceContext) {
		this.#logger = createModuleLogger(`XKeysSE/${surfaceId}`)
		this.#device = device
		this.#model = model
		this.#surfaceId = surfaceId
		this.#context = context

		this.#device.on('error', (error: unknown) => {
			if (this.#closed) return
			this.#logger.error(`HID error: ${error}`)
			this.#context.disconnect(error instanceof Error ? error : new Error(String(error)))
		})

		this.#device.on('data', (data: Buffer) => this.#handleReport(data))
	}

	#handleReport(data: Buffer): void {
		const state = decodeReport(this.#model, data)
		if (!state) {
			this.#logger.debug(`Ignoring unexpected report of ${data.length} bytes`)
			return
		}

		// Releases first, so that a key moving under a large cap never looks held twice
		for (const id of this.#pressed) {
			if (!state.pressed.has(id)) this.#context.keyUpById(id)
		}
		for (const id of state.pressed) {
			if (!this.#pressed.has(id)) this.#context.keyDownById(id)
		}
		const pressChanged = this.#pressed.size > 0 !== state.pressed.size > 0
		this.#pressed = state.pressed

		if (state.programSwitch !== this.#programSwitch) {
			this.#programSwitch = state.programSwitch
			this.#context.sendVariableValue(VAR_PROGRAM_SWITCH, state.programSwitch)
		}

		if (pressChanged && this.#pressLed !== 'none') this.#syncLeds()
	}

	#syncLeds(): void {
		const anyPressed = this.#pressed.size > 0
		const green = this.#greenFromVariable || (anyPressed && this.#pressLed === 'green')
		const red = this.#redFromVariable || (anyPressed && this.#pressLed === 'red')
		void this.#writeLeds(green, red)
	}

	async #writeLeds(green: boolean, red: boolean): Promise<void> {
		const report = encodeLeds(green, red)
		const bitmap = report[8]
		if (bitmap === this.#lastLeds) return this.#writeQueue
		this.#lastLeds = bitmap

		this.#writeQueue = this.#writeQueue
			.then(async () => {
				await this.#device.write(report)
			})
			.catch((e) => {
				this.#lastLeds = undefined
				this.#logger.debug(`Failed to set LEDs: ${e}`)
			})
		return this.#writeQueue
	}

	async init(): Promise<void> {
		await this.#writeLeds(false, false)
	}

	async close(): Promise<void> {
		await this.#writeLeds(false, false).catch(() => null)
		this.#closed = true
		await this.#device.close().catch(() => null)
	}

	async updateConfig(config: Record<string, any>): Promise<void> {
		const pressLed = config[CONFIG_PRESS_LED]
		this.#pressLed = pressLed === 'green' || pressLed === 'red' ? pressLed : 'none'
		this.#syncLeds()
	}

	updateCapabilities(_capabilities: HostCapabilities): void {
		// Not used
	}

	async ready(): Promise<void> {
		this.#syncLeds()
	}

	onVariableValue(name: string, value: unknown): void {
		if (name === VAR_GREEN_LED) {
			this.#greenFromVariable = isTruthy(value)
		} else if (name === VAR_RED_LED) {
			this.#redFromVariable = isTruthy(value)
		} else {
			return
		}
		this.#syncLeds()
	}

	async setBrightness(_percent: number): Promise<void> {
		// No backlight on SE units
	}

	async blank(): Promise<void> {
		// Keys have no backlight; the LEDs belong to the user's variables, so they are only reset on close
	}

	async draw(_signal: AbortSignal, _drawProps: SurfaceDrawProps): Promise<void> {
		// Nothing to draw
	}

	async showStatus(_signal: AbortSignal, _cardGenerator: CardGenerator, _statusMessage: string): Promise<void> {
		// Nothing to display
	}
}
