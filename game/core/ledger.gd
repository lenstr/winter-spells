class_name Ledger
extends RefCounted

## Alternate between complete snapshots. A damaged last write leaves the
## previous generation untouched. Imports are decoded from data, never objects.
const LIMIT: int = YearArchive.LIMIT
const UNDO: String = "before-change.json"
var players: Array[Progress] = [Progress.new(0), Progress.new(1)]
var elapsed: float = 0.0
## Keep both records for transfers, but never activate split screen on a
## phone, even when loading or restoring a shared desktop save.
var duo: bool = false:
	set(value):
		duo = value and not PhoneGraphics.enabled
var available: bool = true
var recovered: bool = false
var revision: int = 0
var _folder: String
var _enabled: bool
var _previous: String = ""


func _init(folder: String = "user://school", enabled: bool = true) -> void:
	_folder = folder
	_enabled = enabled
	if not enabled:
		return
	var absolute: String = ProjectSettings.globalize_path(_folder)
	if DirAccess.make_dir_recursive_absolute(absolute) != OK:
		available = false
		return
	for i: int in range(2):
		var path: String = _path(i)
		if not FileAccess.file_exists(path):
			continue
		var copy: YearArchive = YearArchive.decode(read_file(path))
		if not copy or not copy.complete() or copy.revision < 1:
			recovered = true
			continue
		if copy.revision > revision:
			revision = copy.revision
			players = copy.players
			elapsed = copy.seconds
			duo = copy.duo
	if recovered and revision == 0:
		var before: YearArchive = previous()
		if before and before.complete():
			players = before.players
			elapsed = before.seconds
			duo = before.duo


func _path(index: int) -> String:
	return _folder.path_join("save-%d.json" % index)


static func read_file(path: String) -> String:
	var file: FileAccess = FileAccess.open(path, FileAccess.READ)
	if not file or file.get_length() > LIMIT:
		return ""
	var data: PackedByteArray = file.get_buffer(file.get_length())
	file.close()
	if data.has(0):
		return ""
	return data.get_string_from_utf8()


func snapshot(number: int = -1) -> String:
	var data: Dictionary = {
		"format": YearArchive.FORMAT,
		"revision": maxi(1, revision if number == -1 else number),
		"seconds": elapsed,
		"duo": duo,
		"players": [players[0].encode(), players[1].encode()]
	}
	return JSON.stringify(data)


func _write(path: String, raw: String) -> bool:
	var buffer: PackedByteArray = raw.to_utf8_buffer()
	var file: FileAccess = FileAccess.open(path, FileAccess.WRITE)
	if not file:
		return false
	file.store_buffer(buffer)
	file.flush()
	var ok: bool = file.get_error() == OK and file.get_length() == buffer.size()
	file.close()
	return ok


func store() -> bool:
	if not _enabled:
		return true
	var next: int = revision + 1
	available = _write(_path(next % 2), snapshot(next))
	if available:
		revision = next
	return available


static func imported(raw: String, slot: int) -> Progress:
	var archive: YearArchive = YearArchive.decode(raw, slot)
	return archive.players[slot] if archive else null


func previous() -> YearArchive:
	var raw: String = read_file(_folder.path_join(UNDO)) if _enabled else _previous
	var backup: YearArchive = YearArchive.decode(raw)
	return backup if backup and backup.complete() and backup.revision >= 1 else null


func _protect() -> bool:
	if not _enabled:
		_previous = snapshot()
		return true
	var path: String = _folder.path_join(UNDO)
	var temporary: String = path + ".new"
	if not _write(temporary, snapshot()):
		return false
	# Keep the old undo point until its replacement has been validated.
	var protected: YearArchive = YearArchive.decode(read_file(temporary))
	if not protected or not protected.complete():
		return false
	return DirAccess.rename_absolute(temporary, path) == OK


func _commit(next: Array[Progress], time: float, split: bool) -> bool:
	if not _protect():
		available = false
		return false
	var old: Array[Progress] = players
	var before: float = elapsed
	var together: bool = duo
	players = next
	elapsed = time
	duo = split
	if store():
		return true
	players = old
	elapsed = before
	duo = together
	return false


func exchange(slot: int, save: Progress, seconds: float = -1) -> bool:
	if not save or slot not in [0, 1] or save.player != slot:
		return false
	var next: Array[Progress] = players.duplicate()
	next[slot] = save
	return _commit(next, elapsed if seconds < 0 else clampf(seconds, 0, School.DAY), duo)


func restore(year: YearArchive, source: int, target: int, with_time: bool) -> bool:
	if not year:
		return false
	var time: float = year.seconds if with_time and year.seconds >= 0 else elapsed
	if source == -1 and year.complete():
		return _commit([year.copy(0, 0), year.copy(1, 1)], time, year.duo)
	return exchange(target, year.copy(source, target), time)
