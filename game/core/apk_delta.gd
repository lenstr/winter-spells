class_name ApkDelta
extends RefCounted

## See tools/android/delta.ts. Both inputs are read in bounded chunks.
const LITERAL := 0xffffffff
const CHUNK := 1024 * 1024
const MAX_APK := 512 * CHUNK


static func restore(base: String, patch: String, output: String, size: int, digest: String) -> bool:
	var original := FileAccess.open(base, FileAccess.READ)
	var delta := FileAccess.open(patch, FileAccess.READ)
	if not original or not delta or size <= 0 or size > MAX_APK:
		return false
	var apk := FileAccess.open(output, FileAccess.WRITE)
	if not apk:
		return false
	var ok := _copy(original, delta, apk, size)
	apk.close()
	if ok and digest.length() == 64 and FileAccess.get_sha256(output) == digest:
		return true
	DirAccess.remove_absolute(output)
	return false


static func _copy(original: FileAccess, delta: FileAccess, apk: FileAccess, size: int) -> bool:
	var records := 0
	while delta.get_position() < delta.get_length():
		records += 1
		if records > 1000000 or delta.get_length() - delta.get_position() < 8:
			return false
		var offset := delta.get_32()
		var count := delta.get_32()
		if count == 0 or count > size - apk.get_position():
			return false
		var source := delta if offset == LITERAL else original
		if source == original:
			if offset + count > original.get_length():
				return false
			original.seek(offset)
		while count > 0:
			var length := mini(count, CHUNK)
			var data := source.get_buffer(length)
			if data.size() != length or not apk.store_buffer(data):
				return false
			count -= length
	return apk.get_position() == size
