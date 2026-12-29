@tool
class_name RailPier
extends WorldPiece

## The following span reaches the next pier in the same scene branch.
@export_enum("arch", "arch_west", "arch_station", "arch_east") var span: String = "arch"
@export_range(0.5, 50, 0.01) var rail_height: float = 17.93
