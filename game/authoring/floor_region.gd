@tool
class_name FloorRegion
extends Area3D

## Walkable surface in local XZ. A positive rise climbs in local -Z.
## The centre of the collision shape is the elevation at the midpoint.
@export var location: String = "Двор замка"
@export var zone: String = "yard"
@export_flags(
	"Западный тайник",
	"Восточный тайник",
	"Крыло",
	"Роща",
	"Звезда",
	"Прилив",
	"Ученик",
	"Верхний ярус",
	"Терраса",
	"Второй ярус залов:512",
	"Третий ярус залов:1024",
	"Четвёртый ярус залов:2048",
	"Нижний ярус залов:4096"
)
var required_mask: int = 0
@export_flags(
	"Западный тайник",
	"Восточный тайник",
	"Крыло",
	"Роща",
	"Звезда",
	"Прилив",
	"Ученик",
	"Верхний ярус",
	"Терраса",
	"Второй ярус залов:512",
	"Третий ярус залов:1024",
	"Четвёртый ярус залов:2048",
	"Нижний ярус залов:4096"
)
var exclude_mask: int = 0
## Leave off to allow the lens behind furniture without opening an extra route.
@export var walkable: bool = true
@export var can_fly: bool = false
@export var rise: float = 0.0
## Zero is a smooth ramp. On stairs the body moves on the slope,
## while the soles and their shadows use the individual treads.
@export_range(0, 128, 1) var tread_count: int = 0
@export_range(-0.15, 0.15, 0.001) var tread_offset: float = 0
@export_enum("По поверхности", "Снег", "Сухой настил") var winter_cover: int = 0
@export var indoor: bool = false
@export var priority_order: int = 1
@export_range(0.7, 40.0, 0.05) var headroom: float = 30.0
## Кровля над участком. Автоматически укрываются интерьеры и проходы
## с ограничением высоты камеры. Для открытого балкона выберите «Небо».
@export_enum("Автоматически", "Небо", "Под крышей") var weather_cover: int = 0
## Высота от пола до края кровли. Ноль использует высоту прохода.
@export_range(0.0, 60.0, 0.1) var roof_height: float = 0.0
## Вынос крыши за край пола. На маршрут и столкновения стен не влияет.
@export_range(0.0, 6.0, 0.01) var roof_overhang: float = 0
@export_group("Камера")
## Для крытой галереи с боковыми пролётами. Вдоль моста камера ближе к
## оси прохода, при повороте к открытой стороне сохраняет горизонт.
@export var open_sides: bool = false
## Zero preserves free zoom. A small room may need a closer camera.
@export_range(0, 9.0, 0.001) var camera_reach: float = 0
## За сколько метров до края комнаты сократить вынос и поднять камеру.
@export_range(0, 5, 0.01) var camera_approach: float = 0
## Высота камеры относительно обычной. В проходе изменение плавное.
@export_range(-0.65, 1.5, 0.01) var camera_lift: float = 0
## Боковой вынос камеры внутри помещения в метрах. В узких проходах
## используется ось дверного проёма, на узком экране вынос ограничен.
@export_range(0, 2.4, 0.01) var camera_shoulder: float = 0.27
## Отступ от стен для осмотра предметов из глубины комнаты.
@export_range(0, 2, 0.01) var camera_inset: float = 0


func _ready() -> void:
	collision_layer = 0
	collision_mask = 0
	monitoring = false
	monitorable = false


func shelter() -> float:
	if weather_cover == 1 or (weather_cover == 0 and not indoor and headroom >= 30):
		return 0
	return roof_height if roof_height > 0 else headroom
