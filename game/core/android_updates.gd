class_name AndroidUpdates
extends HTTPRequest

signal refreshed

const ENDPOINT := "https://api.github.com/repos/lenstr/winter-spells/releases/latest"
const REPO := "https://github.com/lenstr/winter-spells"
const APK := "WinterSpells.apk"

var current: String = ProjectSettings.get_setting("application/config/version", "0.1.0")
var available: String = ""
var notes: String = ""
var status: String = ""
var checking: bool = false
var _next_check: int = 0


func _ready() -> void:
	timeout = 8.0
	body_size_limit = 262144
	request_completed.connect(_completed)


func check(manual: bool = false) -> void:
	var now := Time.get_ticks_msec()
	if checking or (not manual and now < _next_check):
		return
	_next_check = now + 300000
	checking = true
	status = "Проверяем обновления…"
	if request(ENDPOINT, ["User-Agent: WinterSpells/" + current]) != OK:
		_failed()
	else:
		refreshed.emit()


func _failed() -> void:
	checking = false
	status = "Не удалось проверить обновления. Попробуйте позже."
	refreshed.emit()


func _completed(result: int, code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	if result != RESULT_SUCCESS or code != 200:
		_failed()
		return
	var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
	if not parsed is Dictionary:
		_failed()
		return
	var release: Dictionary = parsed
	if not release.get("assets") is Array:
		_failed()
		return
	var tag := str(release.get("tag_name", ""))
	var has_apk := false
	for asset: Variant in release.assets:
		if not asset is Dictionary:
			continue
		var file: Dictionary = asset
		if file.get("name") == APK and file.get("state") == "uploaded":
			has_apk = true
	if not has_apk or not tag.begins_with("v0.1.") or not tag.substr(5).is_valid_int():
		_failed()
		return
	checking = false
	status = "Установлена последняя версия."
	available = ""
	notes = ""
	if tag.substr(5).to_int() > current.get_slice(".", 2).to_int():
		available = tag.substr(1)
		status = "Доступно обновление " + available
		notes = str(release.get("body", "")).get_slice("\n\n", 0).strip_edges().left(200)
	refreshed.emit()


func show_updates(menu: SchoolMenu) -> void:
	var details := status
	if notes:
		details += "\n" + notes
	menu.open("updates", "Обновления", "Версия " + current, details, "pause")
	if available:
		menu.add("obtainium", "Обновить", "switch", "Открыть в Obtainium", true)
		menu.add("release-page", "Открыть релиз в браузере", "journal")
	if not checking:
		menu.add("check-updates", "Проверить обновления", "switch")
	menu.add("pause", "Назад", "left")


func open_release(browser: bool) -> Error:
	if not browser and OS.shell_open("obtainium://add/" + REPO) == OK:
		return OK
	return OS.shell_open(REPO + "/releases/latest")
