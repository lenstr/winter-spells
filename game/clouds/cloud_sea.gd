class_name CloudSea
extends Node3D

## Three drifting banks fill the gap between the mountains and the highest
## flight. Shared small meshes keep the cost independent of the climb.
var _banks: Array[Node3D] = []


func build() -> void:
	for layer: int in range(3):
		var bank := Node3D.new()
		bank.position.y = [245, 441, 665][layer]
		add_child(bank)
		_banks.append(bank)
		for index: int in range(26):
			var shape: int = index % 3
			var cloud: MeshInstance3D = NorthArt.make(
				bank, "cirrus%d" % shape, _puffs.bind(shape)
			)
			var radius: float = 51 + 46 * (index % 4)
			var angle: float = index * 2.4 + layer * 1.5
			var height: float = 14 * cos(index * 3.4)
			if index >= 16:
				# A broken rim of cloud on the horizon, beyond the smaller wisps.
				angle = TAU * (index - 16) / 10 + layer
				radius = 232
				height = 20 + 13 * sin(3 * angle)
			cloud.position = Vector3(sin(angle) * radius, height, cos(angle) * radius)
			cloud.rotation.y = angle
			cloud.scale = Vector3.ONE * (0.66 + radius * 0.006)
			if index >= 16:
				cloud.scale.x = 2.82


static func _puffs(art: NorthArt, shape: int) -> void:
	for i: int in range(10):
		var t: float = (i - 4.5) / 4.5
		var h: float = 1 - absf(t)
		var a: float = i * 1.91 + shape
		var centre := Vector3(t * 27, h * 5 + sin(a) * 2, 8 * cos(a))
		var size := Vector3(12, 4 + h * 7, 11)
		var tint: Color = Color("dddffb").lerp(Color("fff7ec"), h)
		art._ball(centre, size, tint, 9, 6)


func follow(at: Vector3, time: float) -> void:
	for i: int in range(_banks.size()):
		var bank: Node3D = _banks[i]
		var gap: float = absf(at.y - bank.position.y)
		bank.visible = gap < 315
		if not bank.visible:
			continue
		bank.position.x = at.x
		bank.position.z = at.z
		bank.rotation.y = time * (0.007 + 0.002 * i)
		# A clear column surrounds the rider even while passing through a bank.
		bank.scale = Vector3.ONE * (1 - smoothstep(260, 320, gap))
