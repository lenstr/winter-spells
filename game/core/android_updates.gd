class_name AndroidUpdates
extends HTTPRequest

signal refreshed

const ENDPOINT := "https://api.github.com/repos/lenstr/winter-spells/releases/latest"
const REPO := "https://github.com/lenstr/winter-spells"
const APK_PATH := "user://WinterSpells.apk"
const BASE_PATH := "user://WinterSpells.base"
const PATCH_PATH := "user://WinterSpells.delta"
const APK := "WinterSpells.apk"

var current: String = ProjectSettings.get_setting("application/config/version", "0.1.0")
var available: String = ""
var notes: String = ""
var status: String = ""
var checking: bool = false
var _apk_size := 0
var _apk_digest := ""
var _patch_size := 0
var _patch_digest := ""
var _verified := ""
var _worker := Thread.new()
var _next_check: int = 0


func _ready() -> void:
	DirAccess.remove_absolute(BASE_PATH)
	DirAccess.remove_absolute(APK_PATH)
	DirAccess.remove_absolute(PATCH_PATH)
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
	var apk: Dictionary = {}
	var patch: Dictionary = {}
	for item: Variant in release.assets:
		if not item is Dictionary:
			continue
		var asset: Dictionary = item
		if asset.get("state") != "uploaded":
			continue
		if asset.get("name") == APK:
			apk = asset
		elif asset.get("name") == "from-v%s.delta" % current:
			patch = asset
	if apk.is_empty() or not tag.begins_with("v0.1.") or not tag.substr(5).is_valid_int():
		_failed()
		return
	checking = false
	status = "Установлена последняя версия."
	available = ""
	notes = ""
	_patch_size = 0
	_apk_digest = ""
	if tag.substr(5).to_int() > current.get_slice(".", 2).to_int():
		available = tag.substr(1)
		_select_patch(apk, patch)
		status = "Доступно обновление " + available
		notes = str(release.get("body", "")).get_slice("\n\n", 0).strip_edges().left(200)
	refreshed.emit()


func _select_patch(apk: Dictionary, patch: Dictionary) -> void:
	var size: int = apk.get("size", 0)
	var length: int = patch.get("size", 0)
	var digest := str(apk.get("digest", "")).trim_prefix("sha256:")
	var patch_hash := str(patch.get("digest", "")).trim_prefix("sha256:")
	if size <= 0 or size > ApkDelta.MAX_APK or length <= 0 or length >= size:
		return
	if digest.length() != 64 or patch_hash.length() != 64:
		return
	_apk_size = size
	_apk_digest = digest
	_patch_size = length
	_patch_digest = patch_hash


func download_patch() -> void:
	if checking or not _patch_size or not available:
		return
	var runtime := Engine.get_singleton("AndroidRuntime")
	if not runtime:
		_patch_failed()
		return
	var activity: Object = runtime.call("getActivity")
	if not activity:
		_patch_failed()
		return
	var base := str(activity.call("getPackageCodePath"))
	if not base.begins_with("/"):
		_patch_failed()
		return
	_download(base)


func _download(base: String) -> void:
	checking = true
	status = "Загружаем обновление…"
	refreshed.emit()
	var transfer := HTTPRequest.new()
	add_child(transfer)
	transfer.timeout = 120
	transfer.body_size_limit = _patch_size
	transfer.download_file = PATCH_PATH
	var url := REPO + "/releases/download/v%s/from-v%s.delta" % [available, current]
	var ok := false
	if transfer.request(url) == OK:
		var result: Array = await transfer.request_completed
		ok = result[0] == RESULT_SUCCESS and result[1] == 200
	transfer.queue_free()
	if not ok:
		_patch_failed("Не удалось скачать патч.")
		return
	status = "Собираем и проверяем APK…"
	refreshed.emit()
	if _worker.start(_restore.bind(base)) != OK:
		_patch_failed("Не удалось запустить сборку APK.")


## Godot's Android file backend cannot open /data/app/.../base.apk.
## Android can read our own package without storage permissions.
static func copy_installed(base: String, destination: String) -> bool:
	var input_class := JavaClassWrapper.wrap("java.io.FileInputStream")
	var output_class := JavaClassWrapper.wrap("java.io.FileOutputStream")
	var source: Object = input_class.call("FileInputStream", base)
	if not source:
		return false
	var target: Object = output_class.call("FileOutputStream", ProjectSettings.globalize_path(destination))
	if not target:
		source.call("close")
		return false
	var reader: Object = source.call("getChannel")
	var writer: Object = target.call("getChannel")
	var size: int = reader.call("size")
	var offset := 0
	while offset < size:
		var count: Variant = reader.call("transferTo", offset, size - offset, writer)
		if not count is int or count <= 0:
			break
		offset += count
	target.call("close")
	source.call("close")
	return size > 0 and offset == size


func _restore(base: String) -> void:
	var error := ""
	if FileAccess.get_sha256(PATCH_PATH) != _patch_digest:
		error = "Не совпала контрольная сумма патча."
	elif OS.has_feature("android") and not copy_installed(base, BASE_PATH):
		error = "Не удалось скопировать установленную игру. Проверьте свободное место."
	else:
		var original := BASE_PATH if OS.has_feature("android") else base
		if not ApkDelta.restore(original, PATCH_PATH, APK_PATH, _apk_size, _apk_digest):
			error = "Не удалось восстановить или проверить APK."
	DirAccess.remove_absolute(BASE_PATH)
	_restored.call_deferred(error)


func _restored(error: String) -> void:
	_worker.wait_to_finish()
	if error:
		_patch_failed(error)
		return
	DirAccess.remove_absolute(PATCH_PATH)
	checking = false
	_verified = _apk_digest
	status = "Версия %s готова к установке." % available
	refreshed.emit()


func _patch_failed(reason: String = "Не удалось найти установленную игру.") -> void:
	DirAccess.remove_absolute(PATCH_PATH)
	checking = false
	status = reason + " Можно скачать полный APK."
	refreshed.emit()


func _exit_tree() -> void:
	if _worker.is_started():
		_worker.wait_to_finish()


func install() -> Error:
	if not _verified or _verified != _apk_digest or not FileAccess.file_exists(APK_PATH):
		return ERR_UNAVAILABLE
	return OS.shell_open(ProjectSettings.globalize_path(APK_PATH))


func show_updates(menu: SchoolMenu) -> void:
	var details := status
	if notes:
		details += "\n" + notes
	menu.open("updates", "Обновления", "Версия " + current, details, "pause")
	if available and not checking:
		if _verified and _verified == _apk_digest:
			menu.add("install-update", "Установить", "switch", "Подтвердите установку в Android", true)
		elif _patch_size:
			var label := "Обновить · %.2f МБ" % (_patch_size / 1000000.0)
			menu.add("download-update", label, "switch", "Скачать только изменения", true)
		menu.add("release-page", "Скачать полный APK", "journal", "Открыть в браузере", not _patch_size)
	if not checking:
		menu.add("check-updates", "Проверить обновления", "switch")
	menu.add("pause", "Назад", "left")


func open_release() -> Error:
	return OS.shell_open(REPO + "/releases/latest/download/" + APK)
