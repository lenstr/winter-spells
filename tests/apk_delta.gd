extends SceneTree


func _initialize() -> void:
	var prefix := ProjectSettings.globalize_path("res://build/test-delta-")
	var base := prefix + "base"
	var patch := prefix + "patch"
	var output := prefix + "out"
	var file := FileAccess.open(base, FileAccess.WRITE)
	file.store_buffer("winter".to_utf8_buffer())
	file.close()
	file = FileAccess.open(patch, FileAccess.WRITE)
	file.store_32(1)
	file.store_32(3)
	file.store_32(ApkDelta.LITERAL)
	file.store_32(2)
	file.store_buffer("ro".to_utf8_buffer())
	file.close()
	var digest := "intro".sha256_text()
	var ok := ApkDelta.restore(base, patch, output, 5, digest)
	ok = ok and not ApkDelta.restore(base, patch, output, 5, "wrong".sha256_text())
	ok = ok and not FileAccess.file_exists(output)
	ok = ok and not ApkDelta.restore(base, patch, output, 4, digest)
	file = FileAccess.open(patch, FileAccess.READ_WRITE)
	file.resize(17)
	file.close()
	ok = ok and not ApkDelta.restore(base, patch, output, 5, digest)
	ok = ok and not FileAccess.file_exists(output)
	DirAccess.remove_absolute(base)
	DirAccess.remove_absolute(patch)
	quit(0 if ok else 1)
