@tool
class_name MeshPages
extends RefCounted

## In exports the header and each group of adjacent vertex streams have
## independent compressed frames. A range always fits in one page.
const MAGIC: int = 0x32505357  # WSP2
const LIMIT: int = 5
static var _recent: Array[Page] = []
var _ends: PackedInt32Array = []
var _pages: Array[Page] = []
var _file: String
var header_size: int


class Page:
	var offset: int
	var length: int
	var start: int
	var size: int
	var data: PackedByteArray


func read(file: FileAccess) -> Dictionary:
	_file = file.get_path()
	header_size = file.get_32()
	var compressed: int = file.get_32()
	var count: int = file.get_32()
	var offset: int = 16 + count * 8 + compressed
	var start: int = 0
	for index: int in range(count):
		var page: Page = Page.new()
		page.offset = offset
		page.length = file.get_32()
		page.start = start
		page.size = file.get_32()
		start += page.size
		offset += page.length
		_ends.append(start)
		_pages.append(page)
	var header: PackedByteArray = file.get_buffer(compressed).decompress(
		header_size, FileAccess.COMPRESSION_ZSTD
	)
	var directory: Dictionary = bytes_to_var(header)
	return directory


func block(first: int, length: int) -> PackedByteArray:
	if length <= 0:
		return PackedByteArray()
	var index: int = _ends.bsearch(first + length)
	var page: Page = _pages[index]
	if page.data.is_empty():
		_fetch(page, index)
	else:
		_recent.erase(page)
	_recent.append(page)
	var local: int = first - page.start
	return page.data.slice(local, local + length)


func _fetch(page: Page, index: int) -> void:
	var began: int = Time.get_ticks_usec() if LoadTrace.enabled else 0
	if _recent.size() >= LIMIT:
		var oldest: Page = _recent.pop_front()
		oldest.data.clear()
	var file: FileAccess = FileAccess.open(_file, FileAccess.READ)
	file.seek(page.offset)
	page.data = file.get_buffer(page.length).decompress(page.size, FileAccess.COMPRESSION_ZSTD)
	if LoadTrace.enabled:
		LoadTrace.asset("page", _file.get_file() + "/" + str(index), began, page.size)
