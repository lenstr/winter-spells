extends SceneTree


func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	var target := FileAccess.open(args[1], FileAccess.READ)
	var output := args[2] + ".apk"
	var ok := ApkDelta.restore(
		args[0], args[2], output, target.get_length(), FileAccess.get_sha256(args[1])
	)
	if ok:
		DirAccess.remove_absolute(output)
		print("Verified APK from ", args[2])
	quit(0 if ok else 1)
