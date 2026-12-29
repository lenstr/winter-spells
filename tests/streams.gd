extends SceneTree

const Writer = preload("res://addons/grove_export/mesh_pages.gd")
var temporary: String
var checks: int = 0
var failures: int = 0
var archives: int = 0
var chunks: int = 0
var total: int = 0
var prior: int = 0
var expanded: int = 0


func _initialize() -> void:
	temporary = "res://build/streams-%d.tmp" % OS.get_process_id()
	var began: int = Time.get_ticks_msec()
	for entry: String in DirAccess.get_files_at(DataArchive.FOLDER):
		if entry.ends_with(".wsp"):
			_test(entry.get_basename())
	if FileAccess.file_exists(temporary):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(temporary))
	var resident: int = 0
	for page: MeshPages.Page in MeshPages._recent:
		resident += page.data.size()
	_expect(resident <= MeshPages.LIMIT * 2 * 1024 * 1024, "bounded memory")
	_expect(archives > 35 and checks > 6000, "cover large libraries")
	print(
		"Archive pages ",
		archives,
		" packs, ",
		chunks,
		" pages, ",
		checks,
		" checks, original ",
		prior,
		" packed ",
		total,
		" raw ",
		expanded,
		" resident ",
		resident,
		" in ",
		Time.get_ticks_msec() - began,
		" ms, failures ",
		failures
	)
	quit(1 if failures else 0)


func _test(key: String) -> void:
	var source: DataArchive = DataArchive.new()
	source.open_pack(key)
	var bytes: PackedByteArray = Writer.encode(source)
	if bytes.is_empty():
		return
	archives += 1
	expanded += source._bytes.size()
	total += bytes.size()
	var original: FileAccess = FileAccess.open(DataArchive.FOLDER + key + ".wsp", FileAccess.READ)
	prior += original.get_length()
	var file: FileAccess = FileAccess.open(temporary, FileAccess.WRITE)
	file.store_buffer(bytes)
	file.close()
	var book: DataArchive = DataArchive.new()
	book.read_archive(FileAccess.open(temporary, FileAccess.READ))
	_expect(book._bytes.is_empty(), key + " retains no whole page set")
	_expect(book.header == source.header, key + " metadata")
	chunks += book._pages._pages.size()
	for part: String in source._ranges:
		_expect(book.block(part) == source.block(part), key + "/" + part)
	if book._pages._pages.size() > MeshPages.LIMIT:
		var first: String = source._ranges.keys()[0]
		_expect(book.block(first) == source.block(first), key + " revisit evicted stream")


func _expect(value: bool, reason: String) -> void:
	checks += 1
	if not value:
		failures += 1
		if failures <= 9:
			print("FAIL ", reason)
