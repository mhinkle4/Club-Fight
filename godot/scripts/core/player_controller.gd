extends CharacterBody3D

@export var move_speed: float = 6.4
@export var dash_speed: float = 13.0
@export var dash_duration: float = 0.22
@export var dash_distance_boost: float = 1.35
@export var base_dash_regen_seconds: float = 3.0
@export var hit_iframe_seconds: float = 0.85

var game_state: Node
var aim_dir: Vector2 = Vector2.DOWN
var dash_dir: Vector2 = Vector2.DOWN
var dash_time_left: float = 0.0
var dash_iframe_left: float = 0.0
var hit_iframe_left: float = 0.0
var dash_regen_acc: float = 0.0

@onready var body_mesh: MeshInstance3D = $BodyMesh
var _mat_normal: Material
var _mat_iframe: Material
var _iframe_visual_on: bool = false

func set_game_state(state: Node) -> void:
	game_state = state

func _ready() -> void:
	add_to_group("player")
	_init_iframe_materials()

func _init_iframe_materials() -> void:
	if not body_mesh:
		return
	_mat_normal = body_mesh.material_override
	var base: Material = _mat_normal
	if base == null and body_mesh.mesh:
		base = body_mesh.mesh.surface_get_material(0)
	if base and base is StandardMaterial3D:
		_mat_iframe = (base as StandardMaterial3D).duplicate()
		var m := _mat_iframe as StandardMaterial3D
		m.albedo_color = Color(0.2, 0.95, 1.0, 1.0)
		m.emission_enabled = true
		m.emission = Color(0.2, 0.95, 1.0, 1.0)
		m.emission_energy_multiplier = 1.35
	else:
		# Fallback material if the scene swaps to a non-StandardMaterial later.
		var m := StandardMaterial3D.new()
		m.albedo_color = Color(0.2, 0.95, 1.0, 1.0)
		m.emission_enabled = true
		m.emission = Color(0.2, 0.95, 1.0, 1.0)
		m.emission_energy_multiplier = 1.35
		_mat_iframe = m

func get_aim_dir() -> Vector2:
	return aim_dir

func get_dash_iframe_time_left() -> float:
	return max(dash_iframe_left, hit_iframe_left)

func can_take_damage() -> bool:
	return get_dash_iframe_time_left() <= 0.0

func apply_hit_iframe() -> void:
	hit_iframe_left = hit_iframe_seconds

func hard_stop() -> void:
	velocity = Vector3.ZERO
	dash_time_left = 0.0
	dash_iframe_left = 0.0
	hit_iframe_left = 0.0
	_set_iframe_visual(false)

func process_player(delta: float) -> void:
	if not game_state:
		return

	_regen_dash(delta)
	hit_iframe_left = max(hit_iframe_left - delta, 0.0)
	_update_aim_from_input()
	_update_movement_and_dash(delta)
	_set_iframe_visual(get_dash_iframe_time_left() > 0.0)

func _set_iframe_visual(on: bool) -> void:
	if _iframe_visual_on == on:
		return
	_iframe_visual_on = on
	if not body_mesh:
		return
	if on:
		body_mesh.material_override = _mat_iframe
	else:
		body_mesh.material_override = _mat_normal

func _regen_dash(delta: float) -> void:
	var charges: int = int(game_state.get("dash_charges"))
	var regen_mul: float = max(0.2, float(game_state.get("dash_regen_mul")))
	var regen_seconds: float = base_dash_regen_seconds / regen_mul
	if charges >= 3:
		dash_regen_acc = 0.0
		return
	dash_regen_acc += delta
	while dash_regen_acc >= regen_seconds and charges < 3:
		dash_regen_acc -= regen_seconds
		charges += 1
	game_state.set("dash_charges", charges)

func _update_aim_from_input() -> void:
	var next_aim := Vector2(
		Input.get_action_strength("aim_right") - Input.get_action_strength("aim_left"),
		Input.get_action_strength("aim_down") - Input.get_action_strength("aim_up")
	)
	if next_aim.length() > 0.01:
		aim_dir = next_aim.normalized()

func _update_movement_and_dash(delta: float) -> void:
	var move_input := Vector2(
		Input.get_action_strength("move_right") - Input.get_action_strength("move_left"),
		Input.get_action_strength("move_down") - Input.get_action_strength("move_up")
	)
	if move_input.length() > 0.01:
		dash_dir = move_input.normalized()

	if Input.is_action_just_pressed("dash"):
		var charges: int = int(game_state.get("dash_charges"))
		if charges > 0 and move_input.length() > 0.01:
			game_state.set("dash_charges", charges - 1)
			dash_time_left = dash_duration
			dash_iframe_left = dash_duration
			dash_dir = move_input.normalized()

	if dash_time_left > 0.0:
		dash_time_left -= delta
		dash_iframe_left = max(dash_iframe_left - delta, 0.0)
		velocity = Vector3(dash_dir.x, 0.0, dash_dir.y) * dash_speed * dash_distance_boost
	else:
		var move_dir := move_input.normalized() if move_input.length() > 0.01 else Vector2.ZERO
		velocity = Vector3(move_dir.x, 0.0, move_dir.y) * move_speed

	move_and_slide()
	# Keep player constrained to the circular arena floor.
	var floor_radius := 10.5
	var player_radius := 0.55
	var max_r := floor_radius - player_radius
	var flat := Vector2(global_position.x, global_position.z)
	if flat.length() > max_r:
		flat = flat.normalized() * max_r
		global_position.x = flat.x
		global_position.z = flat.y

