class_name PupilVisitor
extends SecretVisitor

var stage: Stage


func _init(world: Stage) -> void:
	stage = world


func crest() -> String:
	return stage.save.house


func rounds() -> int:
	return stage.save.passages.get(stage.save.house, 0)


func feet() -> Vector3:
	return stage.traveller.hero.position


func wand() -> Vector3:
	var hero: SchoolActor = stage.traveller.hero
	return hero.joint(&"arm_1_tip") if hero.rig else super.wand()


func yaw() -> float:
	return stage.traveller.yaw


func turn(angle: float) -> void:
	stage.traveller.yaw += angle


func speed() -> float:
	return stage.traveller.velocity.length()


func jumping() -> bool:
	return stage.traveller.air_time > 0


func casting() -> bool:
	return stage.traveller.hero.spell > 0


func steering() -> bool:
	return stage.traveller.controls.look().length_squared() > 0.01


func camera() -> Camera3D:
	return stage.camera


func rest() -> void:
	stage.traveller.cancel()


func say(text: String, seconds: float) -> void:
	stage.advice.emit(text, seconds)


func fire(at: Vector3, color: Color) -> void:
	stage.fire(at, color)


func burst(at: Vector3, color: Color, count: int, spread: float, seconds: float) -> void:
	stage.effects.burst(at, color, count, spread, seconds)


func play(key: String, volume: float = 0.58, pitch: float = 1.0) -> void:
	stage.sound.play(key, volume, pitch)


func splash(entry: bool, effort: float) -> void:
	stage.sound.splash(entry, effort)
