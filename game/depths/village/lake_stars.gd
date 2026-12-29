class_name LakeStars
extends VillageDeed

## Aster drew three figures from memory and asks for a second pair of eyes.
func setup() -> void:
	key = "stars"
	title = "Созвездия Астера"
	host = VillageResident.Villager.ASTER


func greeting() -> String:
	var tea: VillageDeed = life._deed("tea")
	if active:
		return "Телескоп у левой стены. Веди его медленно. Созвездия не любят суеты, они и так далеко добирались."
	if done:
		return "Кит, Корона и Медуза снова в атласе! Приходи смотреть в телескоп, когда захочется тишины."
	if tea.done:
		return "После чая Марты я снова вижу дальше собственного носа. Поможешь найти сквозь лёд три созвездия?"
	return "М-м? Кто здесь? Ах, гость! Я Астер, звездочёт. Три созвездия потерялись в моём атласе. А глаза-то уже не те."


func offer(menu: SchoolMenu, resident: WaterResident) -> void:
	if resident == life.who(host) and not active and not done:
		menu.add("reef-v/stars/start", "Я найду созвездия", "star8", "", true)


func command(player: PlayerScreen, verb: String, _value: String) -> void:
	if verb == "start" and not done:
		begin()
		life.speak(
			player,
			life.dive.speaker,
			"Чудесно! Загляни в телескоп. Слева увидишь рисунок. Найди на небе такой же и поймай его в круг."
		)


func solved() -> void:
	if active:
		complete("Атлас Астера снова полон!")


func guide() -> String:
	return "Найди созвездия в телескоп Астера"
