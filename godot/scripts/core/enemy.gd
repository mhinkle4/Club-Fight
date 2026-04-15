extends Node3D

signal enemy_destroyed(score_value: int, world_pos: Vector3)

@export_enum("normal", "chaser") var enemy_kind: String = "normal"
@export var max_hp: int = 1
@export var score_value: int = 25
@export var speed: float = 4.0

var hp: int = 1
var target: Node3D
var move_dir: Vector3 = Vector3(1, 0, 0)
var hit_radius: float = 0.55
var floor_radius: float = 10.5

func _ready() -> void:
	hp = max_hp
	add_to_group("enemies")

func _physics_process(delta: float) -> void:
	if not _is_playing():
		return
	if enemy_kind == "chaser":
		if target == null:
			return
		var to_target := target.global_position - global_position
		to_target.y = 0.0
		if to_target.length() > 0.001:
			var dir := to_target.normalized()
			global_position += dir * speed * delta
	elif enemy_kind == "normal":
		global_position += move_dir * speed * delta
	_keep_on_floor()

func setup(kind: String, hp_value: int, move_speed: float, points: int, target_node: Node3D) -> void:
	enemy_kind = kind
	max_hp = hp_value
	hp = max_hp
	speed = move_speed
	score_value = points
	target = target_node

	if enemy_kind == "normal":
		var to_center := Vector3.ZERO - global_position
		to_center.y = 0.0
		var base_angle := atan2(to_center.z, to_center.x)
		var offset := randf_range(-PI / 3.0, PI / 3.0)
		move_dir = Vector3(cos(base_angle + offset), 0.0, sin(base_angle + offset)).normalized()

	var mesh: MeshInstance3D = get_node_or_null("Mesh")
	var hurt: Area3D = get_node_or_null("Hurtbox")
	if mesh and mesh.mesh is BoxMesh:
		# IMPORTANT: Sub-resources in .tscn are shared across instances.
		# Duplicate per enemy so resizing a chaser doesn't resize all normals.
		mesh.mesh = mesh.mesh.duplicate()

		var mat := StandardMaterial3D.new()
		mat.emission_enabled = true
		mat.emission_energy_multiplier = 0.55
		if enemy_kind == "chaser":
			mat.albedo_color = Color(0.15, 0.95, 0.35, 1.0) # green
			mat.emission = Color(0.15, 0.95, 0.35, 1.0)
		else:
			mat.albedo_color = Color(0.95, 0.18, 0.22, 1.0) # red
			mat.emission = Color(0.95, 0.18, 0.22, 1.0)
		mesh.material_override = mat

		var box_mesh: BoxMesh = mesh.mesh
		if enemy_kind == "chaser":
			box_mesh.size = Vector3(1.45, 1.45, 1.45)
			hit_radius = 0.72
		else:
			box_mesh.size = Vector3(1.1, 1.1, 1.1)
			hit_radius = 0.55
	if hurt:
		var shape_node: CollisionShape3D = hurt.get_node_or_null("CollisionShape3D")
		if shape_node and shape_node.shape is BoxShape3D:
			shape_node.shape = shape_node.shape.duplicate()
			var shape: BoxShape3D = shape_node.shape
			if enemy_kind == "chaser":
				shape.size = Vector3(1.45, 1.45, 1.45)
			else:
				shape.size = Vector3(1.1, 1.1, 1.1)

func get_hit_radius() -> float:
	return hit_radius

func _keep_on_floor() -> void:
	var flat := Vector2(global_position.x, global_position.z)
	var dist := flat.length()
	if dist <= floor_radius:
		return
	var inward := (-flat).normalized()
	flat = flat.normalized() * floor_radius
	global_position.x = flat.x
	global_position.z = flat.y
	if enemy_kind == "normal":
		move_dir = Vector3(inward.x, 0.0, inward.y)

func _is_playing() -> bool:
	var scene := get_tree().current_scene
	if scene == null:
		return false
	var gs: Node = scene.get_node_or_null("GameState")
	if gs == null:
		return true
	return int(gs.get("mode")) == 1

func apply_hit(damage: int) -> void:
	hp -= max(1, damage)
	if hp <= 0:
		enemy_destroyed.emit(score_value, global_position)
		queue_free()

