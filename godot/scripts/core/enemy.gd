extends Node3D

signal enemy_destroyed(score_value: int, world_pos: Vector3)

@export_enum("normal", "chaser") var enemy_kind: String = "normal"
@export var max_hp: int = 1
@export var score_value: int = 25
@export var speed: float = 4.0

var hp: int = 1
var target: Node3D
var hit_radius: float = 0.55

func _ready() -> void:
	hp = max_hp
	add_to_group("enemies")

func _physics_process(delta: float) -> void:
	if target == null:
		return
	if enemy_kind == "chaser" or enemy_kind == "normal":
		var to_target := target.global_position - global_position
		to_target.y = 0.0
		if to_target.length() > 0.001:
			var dir := to_target.normalized()
			global_position += dir * speed * delta

func setup(kind: String, hp_value: int, move_speed: float, points: int, target_node: Node3D) -> void:
	enemy_kind = kind
	max_hp = hp_value
	hp = max_hp
	speed = move_speed
	score_value = points
	target = target_node

	var mesh: MeshInstance3D = get_node_or_null("Mesh")
	var hurt: Area3D = get_node_or_null("Hurtbox")
	if mesh and mesh.mesh is BoxMesh:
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
			var shape: BoxShape3D = shape_node.shape
			if enemy_kind == "chaser":
				shape.size = Vector3(1.45, 1.45, 1.45)
			else:
				shape.size = Vector3(1.1, 1.1, 1.1)

func get_hit_radius() -> float:
	return hit_radius

func apply_hit(damage: int) -> void:
	hp -= max(1, damage)
	if hp <= 0:
		enemy_destroyed.emit(score_value, global_position)
		queue_free()

