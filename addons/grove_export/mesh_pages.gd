@tool
extends RefCounted

## The authored WSP file remains byte-for-byte unchanged. Group its streams
## at export, keeping shared indices, rigs, fixture masks and UVs intact.
const TARGET: int = 2 * 1024 * 1024


static func encode(archive: DataArchive) -> PackedByteArray:
	if not archive.header.has("objects") or archive._bytes.size() < TARGET:
		return PackedByteArray()
	var ends: PackedInt32Array = _boundaries(archive._ranges)
	if ends.is_empty():
		return PackedByteArray()
	var header: PackedByteArray = var_to_bytes(archive.header)
	var metadata: PackedByteArray = header.compress(FileAccess.COMPRESSION_ZSTD)
	var output: PackedByteArray = []
	output.resize(16 + ends.size() * 8)
	output.encode_u32(0, MeshPages.MAGIC)
	output.encode_u32(4, header.size())
	output.encode_u32(8, metadata.size())
	output.encode_u32(12, ends.size())
	output.append_array(metadata)
	var start: int = archive._start
	for i: int in range(ends.size()):
		var end: int = archive._start + ends[i]
		var raw: PackedByteArray = archive._bytes.slice(start, end)
		var packed: PackedByteArray = raw.compress(FileAccess.COMPRESSION_ZSTD)
		output.encode_u32(16 + i * 8, packed.size())
		output.encode_u32(20 + i * 8, raw.size())
		output.append_array(packed)
		start = end
	return output


static func _boundaries(ranges: Dictionary) -> PackedInt32Array:
	var offsets: PackedInt32Array = []
	for key: String in ranges:
		var span: Array = ranges[key]
		var end: int = School.integer(span[0]) + School.integer(span[1])
		if end > 0:
			offsets.append(end)
	offsets.sort()
	var result: PackedInt32Array = []
	var start: int = 0
	var last: int = 0
	for end: int in offsets:
		if end - start > TARGET and last > start:
			result.append(last)
			start = last
		last = end
	if last > start:
		result.append(last)
	return result
