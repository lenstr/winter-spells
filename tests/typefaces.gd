extends SceneTree

## The Web build has no access to the operating system's fallback faces.
## Verify the bundled character tables, not Font.has_char() after fallback.
var characters: Dictionary[String,bool] = {}


func _initialize() -> void:
	_scan("res://game")
	_scan("res://assets/data")
	var failures: int = 0
	for face: Font in [SpellPage.TEXT, SpellPage.BOLD, SpellPage.DISPLAY]:
		var alphabet: String = face.get_supported_chars()
		for letter: String in characters:
			if not alphabet.contains(letter):
				print("Missing U+%04X in %s" % [letter.unicode_at(0), face.resource_path])
				failures += 1
	print("Bundled fonts cover ", characters.size(), " non-ASCII symbols, failures ", failures)
	quit(1 if failures else 0)


func _scan(folder: String) -> void:
	for path: String in DirAccess.get_directories_at(folder):
		_scan(folder.path_join(path))
	for name: String in DirAccess.get_files_at(folder):
		if name.get_extension() not in ["gd", "json", "tscn"]:
			continue
		var text: String = FileAccess.get_file_as_string(folder.path_join(name))
		for letter: String in text:
			if letter.unicode_at(0) > 127:
				characters[letter] = true
