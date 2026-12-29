@tool
class_name SeasonLight
extends Resource

## A palette for one school term. These values stay in the authored
## resource. Each viewport blends them into its own local environment.
@export_group("Небо")
@export var zenith: Color = Color("47208e")
@export var horizon: Color = Color("ff6532")
@export var glow: Color = Color("ff982e")
@export_range(0.01, 1.3, 0.01) var elevation: float = 0.29
@export_group("Освещение")
@export var key: Color = Color("ffd6a5")
@export var ambient: Color = Color("dbc5dc")
@export var bounce: Color = Color("ffa141")
@export_range(0.01, 1.1, 0.005) var key_energy: float = 0.37
@export_range(0.01, 1.1, 0.005) var ambient_energy: float = 0.53
@export_range(0.01, 1.1, 0.005) var bounce_energy: float = 0.19
@export_range(0, 1.0, 0.01) var shadow_density: float = 0.65
@export_group("Дымка")
@export var haze: Color = Color("ae7798")
@export_range(0.0, 0.03, 0.0001) var density: float = 0.0052
