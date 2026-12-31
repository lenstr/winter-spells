extends SceneTree

var failures := 0


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _initialize() -> void:
	var updates := AndroidUpdates.new()
	var menu := SchoolMenu.new()
	updates.current = "0.1.9"
	var release := {
		"tag_name": "v0.1.10",
		"body": "Новая глава\n\ncommit",
		"assets": [{"name": "WinterSpells.apk", "state": "uploaded"}]
	}
	var headers := PackedStringArray()
	var body := JSON.stringify(release).to_utf8_buffer()
	updates._completed(HTTPRequest.RESULT_TIMEOUT, 0, headers, PackedByteArray())
	updates.show_updates(menu)
	_expect(menu.has_action("check-updates") and not menu.has_action("obtainium"), "offline retry")
	updates._completed(HTTPRequest.RESULT_SUCCESS, 200, headers, body)
	updates.show_updates(menu)
	_expect(updates.available == "0.1.10" and updates.notes == "Новая глава", "numeric version")
	_expect(menu.has_action("obtainium") and menu.has_action("release-page"), "both destinations")
	updates._completed(HTTPRequest.RESULT_SUCCESS, 403, headers, PackedByteArray())
	_expect(updates.available == "0.1.10" and not updates.checking, "rate limit keeps known release")
	updates.current = "0.1.10"
	updates._completed(HTTPRequest.RESULT_SUCCESS, 200, headers, body)
	updates.show_updates(menu)
	_expect(not menu.has_action("obtainium"), "same version")
	updates.current = "0.1.11"
	updates._completed(HTTPRequest.RESULT_SUCCESS, 200, headers, body)
	_expect(updates.available.is_empty(), "no downgrade")
	updates.current = "0.1.9"
	release.assets = []
	updates._completed(HTTPRequest.RESULT_SUCCESS, 200, headers, JSON.stringify(release).to_utf8_buffer())
	_expect(updates.available.is_empty(), "missing APK")
	menu.free()
	updates.free()
	quit(failures)
