@tool
class_name WalkLayer
extends Node3D

## A bridge can carry a second walkable surface over a road. Volumes under
## this branch apply only in the selected spaces. Mesh visibility is unchanged.
@export_flags("Долина", "Отдельный маршрут") var spaces: int = 2
