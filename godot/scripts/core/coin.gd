extends Area3D

signal picked(value: int)

@export var value: int = 100

func _ready() -> void:
	body_entered.connect(_on_body_entered)

func _physics_process(delta: float) -> void:
	rotation.y += delta * 2.2

func _on_body_entered(body: Node3D) -> void:
	if body and body.is_in_group("player"):
		picked.emit(value)
		queue_free()

