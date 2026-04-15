extends Area3D

@export var speed: float = 18.0
@export var ttl: float = 1.2

var velocity: Vector3 = Vector3.ZERO
var damage: int = 1
var homing_enabled: bool = false

func _ready() -> void:
	area_entered.connect(_on_area_entered)
	body_entered.connect(_on_body_entered)

func setup(direction_xz: Vector2, damage_amount: int, use_homing: bool) -> void:
	var d: Vector2 = direction_xz.normalized()
	velocity = Vector3(d.x, 0.0, d.y) * speed
	damage = max(1, damage_amount)
	homing_enabled = use_homing
	look_at(global_position + velocity, Vector3.UP)

func _physics_process(delta: float) -> void:
	if not _is_playing():
		return
	if homing_enabled:
		_apply_homing(delta)
	global_position += velocity * delta
	ttl -= delta
	if ttl <= 0.0:
		queue_free()

func _apply_homing(delta: float) -> void:
	var enemies: Array = get_tree().get_nodes_in_group("enemies")
	if enemies.is_empty():
		return

	var nearest: Node3D = null
	var best_dist: float = INF
	for n in enemies:
		if n is Node3D:
			var d: float = global_position.distance_to(n.global_position)
			if d < best_dist:
				best_dist = d
				nearest = n
	if nearest == null:
		return

	var target_dir: Vector3 = (nearest.global_position - global_position)
	target_dir.y = 0.0
	if target_dir.length() <= 0.001:
		return
	target_dir = target_dir.normalized()
	var current: Vector3 = velocity.normalized()
	var turn: float = clamp(delta * 7.5, 0.0, 1.0)
	var mixed: Vector3 = (current * (1.0 - turn) + target_dir * turn).normalized()
	var mag: float = velocity.length()
	velocity = mixed * mag
	look_at(global_position + velocity, Vector3.UP)

func _handle_hit_target(target_node: Node) -> void:
	if target_node and target_node.has_method("apply_hit"):
		target_node.call("apply_hit", damage)
		queue_free()

func _on_area_entered(area: Area3D) -> void:
	if not area:
		return
	var owner: Node = area.get_parent()
	_handle_hit_target(owner)

func _on_body_entered(body: Node3D) -> void:
	_handle_hit_target(body)

func _is_playing() -> bool:
	var scene := get_tree().current_scene
	if scene == null:
		return false
	var gs: Node = scene.get_node_or_null("GameState")
	if gs == null:
		return true
	return int(gs.get("mode")) == 1

