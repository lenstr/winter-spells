extends SceneTree


func _initialize() -> void:
	var errors: int = 0
	var wide: Vector2i = Vector2i(1280, 720)
	var answers: Array[Rect2i] = [
		Rect2i(0, 0, 1280, 720),
		Rect2i(0, 92, 1280, 536),
		Rect2i(280, 0, 720, 720),
		Rect2i(370, 0, 540, 720)
	]
	for i: int in range(answers.size()):
		if StudioCamera.crop(wide, i) != answers[i]:
			errors += 1
	if StudioCamera.crop(Vector2i(390, 844), 3) != Rect2i(0, 162, 390, 520):
		errors += 1
	for w: int in [320, 390, 681, 1024, 1366, 1440, 1920]:
		for h: int in [320, 385, 768, 845, 1080]:
			for i: int in range(4):
				var frame: Rect2i = StudioCamera.crop(Vector2i(w, h), i)
				if (
					frame.position.x < 0
					or frame.position.y < 0
					or frame.end.x > w
					or frame.end.y > h
				):
					errors += 1
				if (
					absi(frame.position.x + frame.end.x - w) > 1
					or absi(frame.position.y + frame.end.y - h) > 1
				):
					errors += 1
	print("145 photo crops, failures ", errors)
	quit(0 if errors == 0 else 1)
