@tool
class_name DataArchive
extends RefCounted

## Archives are shipped with the project. Player files are always plain JSON.
const FOLDER: String = "res://assets/art/"

var id: String
var header: Dictionary
var _bytes: PackedByteArray
var _start: int
var _ranges: Dictionary
var _pages: MeshPages


func open_pack(key: String) -> void:
	var began: int = Time.get_ticks_usec() if LoadTrace.enabled else 0
	id = key
	var file: FileAccess = FileAccess.open(FOLDER + id + ".wsp", FileAccess.READ)
	if not file:
		push_error("Не загружены данные " + key)
		return
	var decoded: int = read_archive(file)
	if LoadTrace.enabled:
		LoadTrace.asset("archive", key, began, decoded)


func read_archive(file: FileAccess) -> int:
	var length: int = file.get_32()
	if length == MeshPages.MAGIC:
		_pages = MeshPages.new()
		header = _pages.read(file)
		_ranges = header.ranges
		_bytes = PackedByteArray()
		return _pages.header_size
	_pages = null
	_bytes = file.get_buffer(file.get_length() - 4).decompress(length, FileAccess.COMPRESSION_ZSTD)
	_start = _bytes.decode_u32(0) + 4
	header = JSON.parse_string(_bytes.slice(4, _start).get_string_from_utf8())
	_ranges = header.ranges
	return _bytes.size()


func block(key: Variant) -> PackedByteArray:
	var span: Array = _ranges[key]
	if _pages:
		return _pages.block(School.integer(span[0]), School.integer(span[1]))
	var begin: int = _start + School.integer(span[0])
	return _bytes.slice(begin, begin + School.integer(span[1]))
