class_name Controls
extends RefCounted

## Inputs are physical keys and independent device IDs. Buttons never write
## to global InputMap actions shared between the two views.
const LEFT: Dictionary[Key, StringName] = {
	KEY_W: &"up",
	KEY_S: &"down",
	KEY_A: &"left",
	KEY_D: &"right",
	KEY_Q: &"look_left",
	KEY_E: &"look_right",
	KEY_SPACE: &"jump",
	KEY_C: &"cast",
	KEY_F: &"use",
	KEY_G: &"guide",
	KEY_B: &"griffin",
	KEY_X: &"broom",
	KEY_TAB: &"hero",
	KEY_M: &"map",
	KEY_K: &"calendar",
	KEY_J: &"journal",
	KEY_T: &"schedule",
	KEY_MINUS: &"inventory",
	KEY_R: &"replay",
	KEY_V: &"sound",
	KEY_ESCAPE: &"pause",
	KEY_P: &"photo",
	KEY_1: &"1",
	KEY_2: &"2",
	KEY_3: &"3",
	KEY_4: &"4",
	KEY_5: &"5",
	KEY_6: &"6",
	KEY_7: &"7",
	KEY_8: &"8",
	KEY_9: &"9"
}
const RIGHT: Dictionary[Key, StringName] = {
	KEY_UP: &"up",
	KEY_DOWN: &"down",
	KEY_LEFT: &"left",
	KEY_RIGHT: &"right",
	KEY_HOME: &"look_left",
	KEY_END: &"look_right",
	KEY_SLASH: &"sprint",
	KEY_KP_ADD: &"sprint",
	KEY_BACKSPACE: &"cast",
	KEY_KP_PERIOD: &"cast",
	KEY_ENTER: &"use",
	KEY_KP_ENTER: &"use",
	KEY_KP_0: &"jump",
	KEY_N: &"griffin",
	KEY_0: &"broom",
	KEY_L: &"guide",
	KEY_U: &"hero",
	KEY_O: &"map",
	KEY_I: &"calendar",
	KEY_Y: &"journal",
	KEY_Z: &"schedule",
	KEY_EQUAL: &"inventory",
	KEY_H: &"pause",
	KEY_COMMA: &"sound",
	KEY_PERIOD: &"photo",
	KEY_SEMICOLON: &"replay",
	KEY_BRACKETLEFT: &"1",
	KEY_BRACKETRIGHT: &"2",
	KEY_BACKSLASH: &"3",
	KEY_KP_1: &"1",
	KEY_KP_2: &"2",
	KEY_KP_3: &"3",
	KEY_KP_4: &"4",
	KEY_KP_5: &"5",
	KEY_KP_6: &"6",
	KEY_KP_7: &"7",
	KEY_KP_8: &"8",
	KEY_KP_9: &"9"
}
const PAD: Dictionary[JoyButton, StringName] = {
	JOY_BUTTON_A: &"jump",
	JOY_BUTTON_B: &"broom",
	JOY_BUTTON_X: &"use",
	JOY_BUTTON_Y: &"griffin",
	JOY_BUTTON_BACK: &"map",
	JOY_BUTTON_START: &"pause",
	JOY_BUTTON_LEFT_STICK: &"hero",
	JOY_BUTTON_RIGHT_STICK: &"photo",
	JOY_BUTTON_LEFT_SHOULDER: &"guide",
	JOY_BUTTON_RIGHT_SHOULDER: &"inventory",
	JOY_BUTTON_DPAD_UP: &"spell_cast",
	JOY_BUTTON_DPAD_DOWN: &"journal",
	JOY_BUTTON_DPAD_LEFT: &"spell_prev",
	JOY_BUTTON_DPAD_RIGHT: &"spell_next"
}
## The bells of the clock trial keep the same three buttons.
const BELLS: Dictionary[StringName, StringName] = {
	&"spell_cast": &"1", &"spell_prev": &"2", &"spell_next": &"3"
}
const MENU_PAD: Dictionary[JoyButton, StringName] = {
	JOY_BUTTON_A: &"use",
	JOY_BUTTON_B: &"pause",
	JOY_BUTTON_DPAD_UP: &"up",
	JOY_BUTTON_DPAD_DOWN: &"down",
	JOY_BUTTON_DPAD_LEFT: &"left",
	JOY_BUTTON_DPAD_RIGHT: &"right"
}

var device: int = -1
var keys: Dictionary[StringName, bool] = {}
var buttons: Dictionary[StringName, bool] = {}
var touch: Dictionary[StringName, bool] = {}
var stick: Vector2 = Vector2.ZERO
var analog: Vector2 = Vector2.ZERO
var camera: Vector2 = Vector2.ZERO
var pad_direction: StringName = &""
var repeat: float = 0.0
var sprint_value: float = 0.0
var cast_value: float = 0.0
var _pad_down: Dictionary[int, StringName] = {}
var _blocked: Dictionary[int, bool] = {}
var _block_magic: bool = false


static func assign(slots: Array[Controls], connected: Array[int]) -> void:
	var free: Array[int] = connected.duplicate()
	for input: Controls in slots:
		if input.device in connected:
			free.erase(input.device)
		elif input.device >= 0:
			input.unplug()
	var order: Array[int] = [0]
	if slots.size() > 1:
		order.assign([1, 0] if free.size() == 1 else [0, 1])
	for i: int in order:
		if not free.is_empty() and slots[i].device == -1:
			slots[i].device = free.pop_front()


static func axes(pair: Vector2) -> Vector2:
	var length: float = pair.length()
	if length <= 0.16:
		return Vector2.ZERO
	return pair.normalized() * pow((minf(1, length) - 0.16) / 0.84, 1.35)


static func slot_for(code: Key, location: KeyLocation, duo: bool) -> int:
	if not duo:
		return 0
	if code == KEY_SHIFT:
		return 1 if location == KEY_LOCATION_RIGHT else 0
	return 1 if RIGHT.has(code) else 0


static func key_action(code: Key, slot: int, duo: bool) -> StringName:
	if code == KEY_SHIFT:
		return &"jump" if slot else &"sprint"
	if slot:
		return RIGHT.get(code, &"")
	if not duo:
		match code:
			KEY_I:
				return &"inventory"
			KEY_KP_1, KEY_KP_2, KEY_KP_3, KEY_KP_4, KEY_KP_5, KEY_KP_6, KEY_KP_7, KEY_KP_8, KEY_KP_9:
				return RIGHT[code]
			KEY_UP, KEY_DOWN, KEY_LEFT, KEY_RIGHT, KEY_ENTER, KEY_KP_ENTER:
				return RIGHT[code]
	return LEFT.get(code, &"")


func pad_button(code: JoyButton, down: bool, menu: bool) -> StringName:
	if _blocked.has(code):
		if not down:
			_blocked.erase(code)
		return &""
	if down and _pad_down.has(code):
		return &""
	var action: StringName = &""
	if down:
		action = MENU_PAD[code] if menu and MENU_PAD.has(code) else PAD.get(code, &"")
		_pad_down[code] = action
	else:
		action = _pad_down.get(code, &"")
		_pad_down.erase(code)
	if not action.is_empty():
		buttons[action] = down or action in _pad_down.values()
	return action


func pad_axis(axis: JoyAxis, value: float) -> StringName:
	match axis:
		JOY_AXIS_LEFT_X:
			analog.x = value
		JOY_AXIS_LEFT_Y:
			analog.y = value
		JOY_AXIS_RIGHT_X:
			camera.x = value
		JOY_AXIS_RIGHT_Y:
			camera.y = value
		JOY_AXIS_TRIGGER_LEFT:
			sprint_value = value
			buttons[&"sprint"] = value > 0.32
		JOY_AXIS_TRIGGER_RIGHT:
			if _block_magic:
				_block_magic = value > 0.32
				return &""
			var was_pressed: bool = cast_value > 0.32
			cast_value = value
			buttons[&"cast"] = value > 0.32
			if was_pressed != buttons[&"cast"]:
				return &"cast"
	return &""


func held(action: StringName) -> bool:
	return keys.get(action, false) or buttons.get(action, false) or touch.get(action, false)


func movement() -> Vector2:
	var digital: Vector2 = Vector2(
		int(held(&"right")) - int(held(&"left")), int(held(&"down")) - int(held(&"up"))
	)
	return (digital + axes(analog) + stick).limit_length()


func look() -> Vector2:
	var turn: float = float(held(&"look_right")) - float(held(&"look_left"))
	return axes(camera) + Vector2(turn, 0)


func menu_move(delta: float) -> StringName:
	var facing: StringName = &""
	if analog.length() > 0.55:
		if absf(analog.x) > absf(analog.y):
			facing = &"right" if analog.x > 0 else &"left"
		else:
			facing = &"down" if analog.y > 0 else &"up"
	repeat -= delta
	if facing != pad_direction or repeat <= 0:
		repeat = 0.35 if facing != pad_direction else 0.13
		pad_direction = facing
		return facing
	return &""


func guide_key(slot: int) -> String:
	if device >= 0:
		return "LB"
	return "L" if slot else "G"


func resume_pad() -> void:
	if device < 0:
		return
	_blocked.clear()
	for i: int in range(JOY_BUTTON_MAX):
		var code: JoyButton = i as JoyButton
		if Input.is_joy_button_pressed(device, code):
			_blocked[i] = true
	_block_magic = Input.get_joy_axis(device, JOY_AXIS_TRIGGER_RIGHT) > 0.32


func unplug() -> void:
	device = -1
	_blocked.clear()
	_block_magic = false
	reset_pad()


func reset_pad() -> void:
	buttons.clear()
	_pad_down.clear()
	analog = Vector2.ZERO
	camera = Vector2.ZERO
	pad_direction = &""
	cast_value = 0.0
	sprint_value = 0.0


func clear() -> void:
	keys.clear()
	touch.clear()
	stick = Vector2.ZERO
	reset_pad()
