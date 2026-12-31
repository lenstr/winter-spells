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
	_expect(menu.has_action("check-updates") and not menu.has_action("release-page"), "offline retry")
	updates._completed(HTTPRequest.RESULT_SUCCESS, 200, headers, body)
	updates.show_updates(menu)
	_expect(updates.available == "0.1.10" and updates.notes == "Новая глава", "numeric version")
	_expect(menu.has_action("release-page") and menu.entries.size() == 3, "full APK fallback")
	updates._completed(HTTPRequest.RESULT_SUCCESS, 403, headers, PackedByteArray())
	_expect(updates.available == "0.1.10" and not updates.checking, "rate limit keeps known release")
	_expect(not menu.has_action("download-update"), "older release without a patch")
	release.assets = [
		{"name": "WinterSpells.apk", "state": "uploaded", "size": 500, "digest": "sha256:" + "a".repeat(64)},
		{"name": "from-v0.1.9.delta", "state": "uploaded", "size": 90, "digest": "sha256:" + "b".repeat(64)}
	]
	body = JSON.stringify(release).to_utf8_buffer()
	updates._completed(HTTPRequest.RESULT_SUCCESS, 200, headers, body)
	updates.show_updates(menu)
	_expect(menu.has_action("download-update") and menu.has_action("release-page"), "matching delta")
	_expect(updates.install() != OK, "unverified file")
	updates.current = "0.1.8"
	updates._completed(HTTPRequest.RESULT_SUCCESS, 200, headers, body)
	updates.show_updates(menu)
	_expect(not menu.has_action("download-update") and menu.has_action("release-page"), "wrong base")
	updates.current = "0.1.10"
	updates._completed(HTTPRequest.RESULT_SUCCESS, 200, headers, body)
	updates.show_updates(menu)
	_expect(not menu.has_action("release-page"), "same version")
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
