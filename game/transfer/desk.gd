class_name TransferDesk
extends SchoolMenu

## Every replacement is preceded by a human-readable preview and an
## explicit confirmation. The other player can continue to move and play.
var pending: YearArchive
var picker: ArchivePicker = ArchivePicker.new()
var _player: PlayerScreen
var _ledger: Ledger
var _slot: int
var _from: int = -2
var _time: bool = false
var _undo: bool = false
var _has_parent_menu: bool = false


func start(player: PlayerScreen) -> void:
	_player = player
	_ledger = player.context.ledger
	_slot = player.save.player
	_has_parent_menu = player.menu and player.menu.visible
	if _has_parent_menu:
		player.menu.hide()
	if player.wardrobe:
		player.wardrobe.release_name()
		player.wardrobe.hide()
		var backdrop: ColorRect = ColorRect.new()
		backdrop.mouse_filter = Control.MOUSE_FILTER_IGNORE
		backdrop.material = player.wardrobe._sun
		backdrop.show_behind_parent = true
		add_child(backdrop)
		backdrop.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	player.controls.clear()
	add_child(picker)
	picker.selected.connect(read_copy)
	picker.status.connect(_home)
	chosen.connect(choose)
	_home()


func _home(message: String = "") -> void:
	pending = null
	_from = -2
	_time = false
	_undo = false
	var note: String = message
	if not note:
		note = "В одной копии будут оба героя, их задания, настройки и общее время дня. При загрузке можно выбрать одного героя."
		if PhoneGraphics.enabled:
			note = "Сохрани копию игры или выбери героя из файла."
		if not _ledger.available:
			note = "Игра не может записать автосохранение. Создайте копию перед выходом."
		elif _ledger.recovered:
			note = "Последняя запись была повреждена. Проверьте восстановленный прогресс и создайте отдельную копию."
	var subtitle: String = "" if PhoneGraphics.enabled else "Игрок %d" % (_slot + 1)
	open("saves", "Сохранения", subtitle, note)
	add("read", "Открыть файл", "journal", "Зимние чары · JSON до 1 МБ", true)
	var backup: String = (
		"Сохранить в файл" if PhoneGraphics.enabled else "Забрать оба профиля одним файлом"
	)
	add("backup", "Создать копию", "satchel", backup)
	if _ledger.previous():
		add(
			"undo", "До последней замены", "switch", "Вернуться к копии перед сбросом или загрузкой"
		)
	add("help", "Из старой игры", "letter", "Как перенести героев и время дня")
	add("exit", "Назад", "left")


func read_copy(raw: String) -> void:
	var archive: YearArchive = YearArchive.decode(raw, _slot)
	if not archive:
		_home(
			"Не удалось прочитать сохранение. Проверьте файл JSON и его размер. Текущая игра сохранена."
		)
		return
	pending = archive
	_undo = false
	_choices()


func _choices() -> void:
	_from = -2
	var title_now: String = "До последней замены" if _undo else "Что перенести?"
	open("choose-save", title_now, pending.source, pending.time_label())
	for i: int in range(2):
		if pending.players[i]:
			add("pick/%d" % i, "Герой %d в мой профиль" % (i + 1), "crest", pending.summary(i))
	if pending.complete():
		var mode: String = "Играть вдвоём" if pending.duo else "Играть одному"
		if PhoneGraphics.enabled:
			mode = "Начать с первого героя"
		add("both", "Два профиля", "switch", mode)
	add("home", "Назад", "left")


func _confirm() -> void:
	var text: String
	var destination: String
	if _from < 0:
		destination = "Два профиля"
		text = pending.summary(0) + "\n" + pending.summary(1)
	else:
		destination = "Игрок %d" % (_slot + 1)
		text = pending.summary(_from)
		if PhoneGraphics.enabled:
			destination = "Мой профиль"
		else:
			text += "\nПрогресс второго участника сохранится."
	text += "\nПеред заменой игра сделает копию для возврата."
	open("confirm-save", "Заменить прогресс?", destination, text)
	add("choose", "Отмена", "left")
	if pending.seconds >= 0:
		add(
			"clock",
			"Перенести время дня",
			"hourglass",
			pending.time_label() if _time else "Оставить текущее общее время",
			false,
			_time
		)
	add("apply", "Заменить и открыть", "journal")
	reset_focus("choose")


func _leave() -> void:
	_player.controls.clear()
	_player.transfer = null
	if _player.wardrobe:
		_player.wardrobe.show()
	if _has_parent_menu:
		_player.menu.show()
	hide()
	queue_free()


func choose(action: String) -> void:
	if action == "back":
		match page:
			"confirm-save":
				_choices()
			"saves":
				_leave()
			_:
				_home()
		return
	if action == "exit":
		_leave()
	elif action == "home":
		_home()
	elif action == "read":
		picker.pick()
	elif action == "backup":
		picker.export_copy(_ledger.snapshot())
	elif action == "help":
		open(
			"transfer-help",
			"Из старой игры",
			"Переезд",
			"Откройте страницу переноса из инструкции и сохраните её кнопку в закладки. Запустите закладку на странице старой игры, где остался прогресс. Браузер создаст копию JSON.\n\nОткройте копию здесь и проверьте имя и награды. Исходная игра останется без изменений."
		)
		if OS.has_feature("web"):
			add("manual", "Открыть страницу переноса", "right")
			add(
				"local",
				"Проверить этот сайт",
				"journal",
				"Если обе игры открывались на одном адресе"
			)
		add("read", "Открыть файл", "journal", "", true)
		add("home", "Назад", "left")
	elif action == "manual" and OS.has_feature("web"):
		var window: JavaScriptObject = JavaScriptBridge.get_interface("window")
		window.call("open", "transfer.html", "_blank", "noopener,noreferrer")
	elif action == "local" and OS.has_feature("web"):
		var storage: JavaScriptObject = JavaScriptBridge.get_interface("localStorage")
		var raw: Dictionary = {}
		if storage:
			for id: String in [
				YearArchive.LEGACY_KEYS[0], YearArchive.LEGACY_KEYS[1], YearArchive.CLOCK
			]:
				raw[id] = storage.call("getItem", id)
		if raw.get(YearArchive.LEGACY_KEYS[0]) or raw.get(YearArchive.LEGACY_KEYS[1]):
			read_copy(JSON.stringify(raw))
		else:
			_home("Здесь нет героев старой версии. Используйте файл для переноса.")
	elif action == "undo":
		pending = _ledger.previous()
		_undo = true
		if pending:
			_choices()
		else:
			_home("Копия недоступна.")
	elif pending:
		_select(action)


func _select(action: String) -> void:
	if action == "choose":
		_choices()
	elif action in ["both", "pick/0", "pick/1"] and page == "choose-save":
		_from = -1 if action == "both" else action.get_slice("/", 1).to_int()
		_time = pending.seconds >= 0 and (_from < 0 or _ledger.elapsed == 0)
		_confirm()
	elif action == "clock" and page == "confirm-save":
		_time = not _time
		_confirm()
		focus_action("clock")
	elif action == "apply" and page == "confirm-save":
		if _ledger.restore(pending, _from, _slot, _time):
			var slot: int = -1 if _from < 0 else _slot
			_player.context.reload(slot)
		else:
			_home("Не удалось записать копию или открыть сохранение. Герои остались прежними.")
