/* eslint-disable n/no-unpublished-import */
// Run with `yarn build && yarn test`: these tests import the compiled protocol module.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { decodeReport, encodeLeds, findModel, isTruthy, modelKeys } from '../dist/protocol.js'

const pro = findModel(0x0291)

/** Idle report captured on a real Professional SE */
const IDLE = [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0x18]

test('Professional SE has 58 keys', () => {
	assert.equal(modelKeys(pro).length, 58)
})

test('idle report: nothing pressed, switch in normal position', () => {
	const state = decodeReport(pro, Uint8Array.from(IDLE))
	assert.deepEqual([...state.pressed], [])
	assert.equal(state.programSwitch, false)
})

test('side switch in program position clears byte 10 bit 4', () => {
	const report = [...IDLE]
	report[10] = 0x08
	assert.equal(decodeReport(pro, Uint8Array.from(report)).programSwitch, true)
})

test('byte = column, bit = row', () => {
	const report = [...IDLE]
	report[0] = 0x01 // row 1, key 1
	report[8] = 0x02 // row 2, key 9
	report[7] = 0x40 // row 7, key 8
	const state = decodeReport(pro, Uint8Array.from(report))
	assert.deepEqual([...state.pressed].sort(), ['0/0', '1/8', '6/7'])
})

test('bits without a physical key are ignored', () => {
	const report = [...IDLE]
	report[8] = 0xfc // column 9 only exists on rows 1-2; bit 7 is never used
	assert.deepEqual([...decodeReport(pro, Uint8Array.from(report)).pressed], [])
})

test('short reports are rejected', () => {
	assert.equal(decodeReport(pro, Uint8Array.from([0, 0, 0])), null)
})

test('LED output report', () => {
	assert.deepEqual(encodeLeds(false, false), [0, 0, 0, 0, 0, 0, 0, 0, 0])
	assert.equal(encodeLeds(true, false)[8], 64)
	assert.equal(encodeLeds(false, true)[8], 128)
	assert.equal(encodeLeds(true, true)[8], 192)
})

test('variable values to LED state', () => {
	for (const v of [true, 1, -1, '1', '2.5', 'on', 'true', 'yes', 'anything']) assert.equal(isTruthy(v), true, String(v))
	for (const v of [false, 0, NaN, '', '0', '0.0', 'false', 'off', 'no', ' OFF ', '$NA', undefined, null])
		assert.equal(isTruthy(v), false, String(v))
})
