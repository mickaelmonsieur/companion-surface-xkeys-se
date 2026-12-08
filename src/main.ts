import {
	createModuleLogger,
	type DiscoveredSurfaceInfo,
	type HIDDevice,
	type OpenSurfaceResult,
	type SurfaceContext,
	type SurfacePlugin,
} from '@companion-surface/base'
import HID from 'node-hid'
import { XKeysSeWrapper } from './instance.js'
import { findModel, PI_VENDOR_ID, SE_USAGE_PAGE, type SeModel } from './protocol.js'
import { createConfigFields, createSurfaceSchema, createTransferVariables } from './surface-schema.js'

const logger = createModuleLogger('Plugin')

interface XKeysSeInfo {
	path: string
	model: SeModel
}

const XKeysSePlugin: SurfacePlugin<XKeysSeInfo> = {
	init: async (): Promise<void> => {
		// Nothing to do
	},
	destroy: async (): Promise<void> => {
		// Nothing to do
	},

	checkSupportsHidDevice: (device: HIDDevice): DiscoveredSurfaceInfo<XKeysSeInfo> | null => {
		if (device.vendorId !== PI_VENDOR_ID) return null

		const model = findModel(device.productId)
		if (!model) return null

		// In software mode the SE exposes a single Consumer interface. Anything else
		// (a keyboard interface of a unit in hardware mode) cannot be used.
		if (device.usagePage !== undefined && device.usagePage !== SE_USAGE_PAGE) return null

		logger.debug(`Found X-keys ${model.name} at ${device.path}`)

		return {
			// SE units have no serial number
			surfaceId: `xkeys-se:${model.slug}`,
			surfaceIdIsNotUnique: true,
			description: `X-keys ${model.name}`,
			pluginInfo: { path: device.path, model },
		}
	},

	openSurface: async (
		surfaceId: string,
		pluginInfo: XKeysSeInfo,
		context: SurfaceContext,
	): Promise<OpenSurfaceResult> => {
		logger.debug(`Opening X-keys ${pluginInfo.model.name} (${surfaceId})`)
		const device = await HID.HIDAsync.open(pluginInfo.path)

		return {
			surface: new XKeysSeWrapper(surfaceId, device, pluginInfo.model, context),
			registerProps: {
				brightness: false,
				surfaceLayout: createSurfaceSchema(pluginInfo.model),
				transferVariables: createTransferVariables(),
				pincodeMap: null,
				configFields: createConfigFields(),
				location: null,
			},
		}
	},
}
export default XKeysSePlugin
