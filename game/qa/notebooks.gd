extends SchoolProbe

## Read the real rendered text and button bounds on the smallest halves
## of a phone. Try the wrong answer first, then retry with the right one.
var lowest: float = INF
var samples: int = 0


func exercise() -> void:
	for slot: int in range(game.players.size()):
		var player: PlayerScreen = pupil(slot)
		player.menu.check_labels = true
		player.ui.toast("", 0)
	for id: int in range(0, 4, game.players.size()):
		for hero: PlayerScreen in game.players:
			LessonSheet.new(hero, id + hero.save.player)
		await _frames(3)
		await _capture("ready_" + str(id))
		var done: bool = false
		var attempt: int = 0
		while not done and attempt < 8:
			done = true
			var sites: Array[Rect2] = []
			for hero: PlayerScreen in game.players:
				var sheet: LessonSheet = hero.menu.activity as LessonSheet
				var trial: Lesson = sheet.lesson
				if trial.finished():
					sites.append(Rect2())
					continue
				_assert_layout(hero, sheet)
				var choice: int = trial.solution[trial.step]
				var wrong: int = (choice + 1) % trial.choices.size()
				sites.append(hero.menu.hits["answer/%d" % choice])
				_tap(hero, wrong)
				done = false
			if done:
				break
			await _frames(2)
			if attempt == 0:
				await _capture("retry_" + str(id))
			for hero: PlayerScreen in game.players:
				var sheet: LessonSheet = hero.menu.activity as LessonSheet
				var task: Lesson = sheet.lesson
				if task.finished():
					continue
				_assert_layout(hero, sheet)
				var answer: int = task.solution[task.step]
				var at: Rect2 = hero.menu.hits["answer/%d" % answer]
				_expect(at.is_equal_approx(sites[hero.save.player]), "stable target on retry")
				_expect(
					not task.correct and task.message == task.hint(), "advice for the missed step"
				)
				_tap(hero, answer)
			await _frames(2)
			attempt += 1
		await _capture("end_" + str(id))
		for hero: PlayerScreen in game.players:
			var page: LessonSheet = hero.menu.activity as LessonSheet
			_expect(page.lesson.finished(), "all answers accepted")
			_assert_layout(hero, page)
			hero.command("close")
	print("SHEETS ", samples, " minimum bottom margin ", lowest)


func _tap(hero: PlayerScreen, index: int) -> void:
	var spot: Vector2 = hero.menu.hits["answer/%d" % index].get_center()
	hero.pointer_down(3 + hero.save.player, spot, true)
	hero.pointer_up(3 + hero.save.player, spot)


func _assert_layout(hero: PlayerScreen, sheet: LessonSheet) -> void:
	var page: SchoolMenu = hero.menu
	var description: String = "course %d step %d" % ([sheet.lesson.index, sheet.lesson.step])
	var margin: float = page.page_rect.end.y - sheet.content_bottom
	lowest = minf(margin, lowest)
	samples += 1
	if margin < -0.5:
		_expect(false, "bottom " + description + " " + str(margin))
	if page.short_labels:
		_expect(false, "cropped " + description + " " + str(page.short_labels))
	for key: String in page.hits:
		if not key.begins_with("answer/") and not key in ["schedule", "close"]:
			continue
		var area: Rect2 = page.hits[key]
		if not page.page_rect.encloses(area) or area.size.x < 40 or area.size.y < 40:
			_expect(false, "small target " + key + " " + str(area) + " " + description)
		if page.action_at(area.get_center()) != key:
			_expect(false, "other key " + key + " " + description)
