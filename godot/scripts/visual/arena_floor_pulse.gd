extends MeshInstance3D

## Visual-only: matches web GameScene floor emissive breathing (no gameplay impact).

func _process(_delta: float) -> void:
	var mat := material_override as StandardMaterial3D
	if mat == null:
		return
	var t: float = Time.get_ticks_msec() / 1000.0
	mat.emission_energy_multiplier = 0.25 + 0.08 * sin(t * 0.9)
