## X-keys SE

Support for the legacy **X-keys SE** keypads from P.I. Engineering, which the
built-in _XKeys_ module does not recognise.

Supported model: **X-keys Professional SE** (58 keys, product id `0x0291`).

### Requirements

The keypad must be in **software mode** (the factory default). In this mode it
works as a plain HID device on macOS, Windows and Linux, with no driver.

If the keypad types characters by itself when you press a key, it is in
_hardware mode_ and Companion cannot see it. Switching it back needs P.I.
Engineering's _SPLAT Converter_ (Windows XP era).

On Linux, give your user access to the device with a udev rule:

```
SUBSYSTEM=="hidraw", ATTRS{idVendor}=="05f3", MODE="0660", TAG+="uaccess"
```

### Layout

The keys are mapped to the same positions as on the keypad: 2 rows of 9 keys,
then 5 rows of 8 keys. SE keys have no backlight, so button colours are not
shown on the keypad.

**Double and quad key caps** press all the switches under them at once. Program
the top-left position of a large cap and leave the other positions under it
empty.

### Indicator LEDs and side switch

In the surface settings (_Surfaces_ → _Configured Surfaces_):

- **Light an LED while a key is held**: green, red or off.
- **Green / red LED expression**: the LED is on while the expression is true
  or non-zero, and off for `false`, `0`, `off` or an empty value. It is
  re-evaluated whenever a variable it uses changes. Examples:
  - `$(custom:on_air)`: follows a custom variable, which buttons can change
    with the _Custom Variable: Set value_ action (`1` / `0`);
  - `$(atem:pgm1_input) == 3`: lights while input 3 is on program (use the
    variable names of your own connections).
- **Variable to store the side switch position to**: pick a custom variable. It
  is set to `true` when the side switch is in the program position, `false`
  otherwise.

Create custom variables in the _Variables_ → _Custom Variables_ tab.
