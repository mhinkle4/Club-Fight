extends Node3D

const PROJECTILE_SCENE: PackedScene = preload("res://scenes/Projectile.tscn")
const ENEMY_SCENE: PackedScene = preload("res://scenes/EnemyTarget.tscn")
const COIN_SCENE: PackedScene = preload("res://scenes/Coin.tscn")

@onready var game_state: Node = $GameState
@onready var player: CharacterBody3D = $WorldRoot/Player
@onready var world_root: Node3D = $WorldRoot
@onready var enemy_container: Node3D = $WorldRoot/EnemyContainer
@onready var coin_container: Node3D = $WorldRoot/CoinContainer
@onready var timer_label: Label = $UIRoot/HUD/TopCenter/TimerMargin/TimerLabel
@onready var score_label: Label = $UIRoot/HUD/TopLeft/ScorePill/ScoreMargin/ScoreLabel
@onready var best_label: Label = $UIRoot/HUD/TopLeft/BestPill/BestMargin/BestLabel
@onready var hearts_label: Label = $UIRoot/HUD/BottomLeft/HeartsLabel
@onready var dashes_label: Label = $UIRoot/HUD/BottomLeft/DashesLabel
@onready var hint_label: Label = $UIRoot/HUD/BottomLeft/HintLabel
@onready var menu_overlay: Control = $UIRoot/MenuOverlay
@onready var pause_overlay: Control = $UIRoot/PauseOverlay
@onready var levelup_overlay: Control = $UIRoot/LevelupOverlay
@onready var gameover_overlay: Control = $UIRoot/GameOverOverlay
@onready var pause_resume: Button = $UIRoot/PauseOverlay/PauseCenter/PauseChip/VBox/PauseActions/PauseResume
@onready var pause_menu: Button = $UIRoot/PauseOverlay/PauseCenter/PauseChip/VBox/PauseActions/PauseMenu
@onready var levelup_title: Label = $UIRoot/LevelupOverlay/LevelupCenter/Panel/VBox/Title
@onready var levelup_opt1: Button = $UIRoot/LevelupOverlay/LevelupCenter/Panel/VBox/ButtonRow/Option1
@onready var levelup_opt2: Button = $UIRoot/LevelupOverlay/LevelupCenter/Panel/VBox/ButtonRow/Option2
@onready var levelup_opt3: Button = $UIRoot/LevelupOverlay/LevelupCenter/Panel/VBox/ButtonRow/Option3
@onready var levelup_pick_hint: Label = $UIRoot/LevelupOverlay/LevelupCenter/Panel/VBox/PickHint
@onready var gameover_subtitle: Label = $UIRoot/GameOverOverlay/GameOverCenter/Panel/VBox/GameOverSubtitle
@onready var menu_start: Button = $UIRoot/MenuOverlay/MenuCenter/Panel/VBox/MenuActions/MenuStart
@onready var menu_ghost: Button = $UIRoot/MenuOverlay/MenuCenter/Panel/VBox/MenuActions/MenuGhost
@onready var gameover_restart: Button = $UIRoot/GameOverOverlay/GameOverCenter/Panel/VBox/GameOverActions/GameOverRestart
@onready var gameover_menu: Button = $UIRoot/GameOverOverlay/GameOverCenter/Panel/VBox/GameOverActions/GameOverMenu

var shot_cooldown_left: float = 0.0
var queued_burst: Array[Dictionary] = []
var spawn_acc_normal: float = 0.0
var spawn_acc_chaser: float = 0.0
var levelup_choices: Array[Dictionary] = []
var levelup_cursor: int = 0
var player_hit_radius: float = 0.55

func _ready() -> void:
	print("Main scene booted")
	if player and player.has_method("set_game_state"):
		player.call("set_game_state", game_state)
	_connect_enemy_signals()
	menu_start.pressed.connect(_start_new_run)
	menu_ghost.pressed.connect(_on_menu_ghost_pressed)
	gameover_restart.pressed.connect(_on_gameover_restart_pressed)
	gameover_menu.pressed.connect(_on_gameover_menu_pressed)
	pause_resume.pressed.connect(_on_pause_resume_pressed)
	pause_menu.pressed.connect(_on_pause_menu_pressed)
	levelup_opt1.pressed.connect(_on_levelup_pick.bind(0))
	levelup_opt2.pressed.connect(_on_levelup_pick.bind(1))
	levelup_opt3.pressed.connect(_on_levelup_pick.bind(2))
	_refresh_debug_hud()

func _on_pause_resume_pressed() -> void:
	if not game_state:
		return
	if int(game_state.get("mode")) == 2:
		game_state.call("set_mode", 1)

func _on_pause_menu_pressed() -> void:
	if not game_state:
		return
	if int(game_state.get("mode")) == 2:
		game_state.call("set_mode", 0)
		if player and player.has_method("hard_stop"):
			player.call("hard_stop")
		levelup_choices.clear()


func _on_menu_ghost_pressed() -> void:
	OS.shell_open("https://www.r3f.dev/")


func _on_gameover_restart_pressed() -> void:
	if not game_state:
		return
	if int(game_state.get("mode")) == 4:
		_start_new_run()


func _on_gameover_menu_pressed() -> void:
	if not game_state:
		return
	if int(game_state.get("mode")) == 4:
		game_state.call("set_mode", 0)
		if player and player.has_method("hard_stop"):
			player.call("hard_stop")
		levelup_choices.clear()


func _start_new_run() -> void:
	if not game_state:
		return
	game_state.call("reset_run")
	if player:
		player.global_position = Vector3(0, 0.8, 0)
		if player.has_method("hard_stop"):
			player.call("hard_stop")
	shot_cooldown_left = 0.0
	queued_burst.clear()
	spawn_acc_normal = 0.0
	spawn_acc_chaser = 0.0
	levelup_choices.clear()
	for c in enemy_container.get_children():
		c.queue_free()
	for c in coin_container.get_children():
		c.queue_free()

func _process(delta: float) -> void:
	if game_state and game_state.has_method("tick"):
		game_state.call("tick", delta)
		_eval_milestones()

	var mode: int = int(game_state.get("mode"))
	if mode == 1 and player and player.has_method("process_player"):
		player.call("process_player", delta)
		_process_combat(delta)
		_process_spawning(delta)
		_process_player_enemy_collisions()

	if Input.is_action_just_pressed("pause"):
		_toggle_pause()
	if Input.is_action_just_pressed("shoot"):
		_on_shoot_pressed()
	if Input.is_action_just_pressed("ui_accept"):
		_on_accept_pressed()
	if Input.is_action_just_pressed("ui_up"):
		_set_levelup_cursor(0)
	if Input.is_action_just_pressed("ui_down"):
		_set_levelup_cursor(1)
	if Input.is_action_just_pressed("ui_right"):
		_set_levelup_cursor(2)
	if Input.is_action_just_pressed("ui_cancel"):
		# Godot binds Esc to ui_cancel by default; don't let it override our pause menu.
		if mode == 3 or mode == 4:
			_on_cancel_pressed()

	_refresh_debug_hud()

func _toggle_pause() -> void:
	if not game_state:
		return

	var mode: int = int(game_state.get("mode"))
	# Keep in sync with GameState.GameMode enum (MENU=0, PLAYING=1, PAUSED=2...).
	if mode == 1:
		game_state.call("set_mode", 2)
		if player and player.has_method("hard_stop"):
			player.call("hard_stop")
	elif mode == 2:
		game_state.call("set_mode", 1)

func _on_shoot_pressed() -> void:
	if not game_state:
		return
	var mode: int = int(game_state.get("mode"))
	if mode == 0:
		_start_new_run()
	elif mode == 3:
		_on_levelup_pick(levelup_cursor)

func _on_accept_pressed() -> void:
	if not game_state:
		return
	var mode: int = int(game_state.get("mode"))
	if mode == 4:
		_start_new_run()
		return
	if mode == 0:
		# Quick polish toggle for audio level during migration.
		var current_db: float = float(game_state.get("master_volume_db"))
		if Input.is_action_pressed("ui_right"):
			game_state.set("master_volume_db", min(6.0, current_db + 2.0))
		elif Input.is_action_pressed("ui_left"):
			game_state.set("master_volume_db", max(-30.0, current_db - 2.0))
		if AudioServer.get_bus_count() > 0:
			AudioServer.set_bus_volume_db(0, float(game_state.get("master_volume_db")))
		game_state.call("save_persistent_state")
		return

func _on_cancel_pressed() -> void:
	if not game_state:
		return
	var mode: int = int(game_state.get("mode"))
	if mode == 1 or mode == 2 or mode == 3:
		game_state.call("set_mode", 0)
		if player and player.has_method("hard_stop"):
			player.call("hard_stop")
		levelup_choices.clear()
	elif mode == 4:
		_on_gameover_menu_pressed()

func _eval_milestones() -> void:
	if not game_state:
		return
	var mode: int = int(game_state.get("mode"))
	if mode != 1:
		return
	if bool(game_state.call("can_claim_2000_heal")):
		game_state.call("claim_2000_heal")
	if bool(game_state.call("can_claim_1000_milestone")):
		game_state.call("claim_1000_milestone")
		game_state.call("set_mode", 3)
		if player and player.has_method("hard_stop"):
			player.call("hard_stop")
		roll_levelup_choices()

func _refresh_debug_hud() -> void:
	if not game_state:
		return
	var mode: int = int(game_state.get("mode"))
	var score: int = int(game_state.get("score"))
	var best: int = int(game_state.get("best_score"))
	var hearts: int = int(game_state.get("hearts"))
	var max_hearts: int = int(game_state.get("max_hearts"))
	var dashes: int = int(game_state.get("dash_charges"))
	var elapsed: float = float(game_state.get("elapsed_seconds"))
	var total_seconds: int = int(floor(elapsed))
	var mins: int = int(total_seconds / 60)
	var secs: int = int(total_seconds % 60)

	timer_label.text = "%02d:%02d" % [mins, secs]
	score_label.text = "Score  %s" % _fmt_int(score)
	best_label.text = "Best  %s" % _fmt_int(best)
	hearts_label.text = "HP: %d/%d" % [hearts, max_hearts]
	dashes_label.text = "Dashes: %d/3" % dashes
	hint_label.text = "WASD move • Arrows aim • Space shoot • Shift dash • Esc pause"
	if mode == 2:
		hint_label.text = "Paused — press Esc to resume"
	elif mode == 0:
		hint_label.text = "WASD move • Arrows aim • Shift dash • Space start | Hold ←/→ + Enter volume"
	elif mode == 3:
		hint_label.text = "Click a buff • or Arrows + Space • Esc: menu"

	menu_overlay.visible = mode == 0
	pause_overlay.visible = mode == 2
	levelup_overlay.visible = mode == 3
	gameover_overlay.visible = mode == 4

	if mode == 4:
		gameover_subtitle.text = "You lasted %ds and scored %s." % [total_seconds, _fmt_int(score)]
		game_state.call("save_persistent_state")

	if mode == 3:
		levelup_title.text = "Choose a Buff"
		levelup_opt1.text = _buff_button_text(0)
		levelup_opt2.text = _buff_button_text(1)
		levelup_opt3.text = _buff_button_text(2)
		levelup_pick_hint.text = "Click a buff to apply it. • Arrows + Space still works."

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_WINDOW_FOCUS_OUT:
		# Prevent stuck movement if focus is lost while keys are pressed.
		if player and player.has_method("hard_stop"):
			player.call("hard_stop")
	elif what == NOTIFICATION_WM_CLOSE_REQUEST:
		if game_state and game_state.has_method("save_persistent_state"):
			game_state.call("save_persistent_state")

func _connect_enemy_signals() -> void:
	if not enemy_container:
		return
	for child in enemy_container.get_children():
		if child.has_signal("enemy_destroyed") and not child.is_connected("enemy_destroyed", _on_enemy_destroyed):
			child.connect("enemy_destroyed", _on_enemy_destroyed)

func _process_combat(delta: float) -> void:
	shot_cooldown_left = max(shot_cooldown_left - delta, 0.0)

	for i in range(queued_burst.size() - 1, -1, -1):
		var pending := queued_burst[i]
		pending["delay"] = float(pending["delay"]) - delta
		if pending["delay"] <= 0.0:
			_spawn_projectile(Vector2(pending["dir_x"], pending["dir_y"]), bool(pending["homing"]), int(pending["damage"]))
			queued_burst.remove_at(i)
		else:
			queued_burst[i] = pending

	if Input.is_action_just_pressed("shoot") and shot_cooldown_left <= 0.0:
		var fire_rate: float = float(game_state.get("fire_rate_mul"))
		var cooldown: float = 0.5 / max(0.2, fire_rate)
		shot_cooldown_left = cooldown

		var aim := Vector2.DOWN
		if player and player.has_method("get_aim_dir"):
			aim = player.call("get_aim_dir")
		if aim.length() < 0.001:
			aim = Vector2.DOWN

		var damage: int = int(game_state.get("projectile_damage"))
		var homing := bool(game_state.get("homing_shots"))
		var spread := bool(game_state.get("spread_shot"))
		var double_shot := bool(game_state.get("double_shot"))

		_spawn_projectile(aim, homing, damage)
		if spread:
			_spawn_projectile(aim.rotated(0.22), homing, damage)
			_spawn_projectile(aim.rotated(-0.22), homing, damage)
		if double_shot:
			queued_burst.append({
				"delay": 0.09,
				"dir_x": aim.x,
				"dir_y": aim.y,
				"homing": homing,
				"damage": damage,
			})

func _spawn_projectile(aim: Vector2, homing: bool, damage: int) -> void:
	var projectile := PROJECTILE_SCENE.instantiate()
	if projectile == null:
		return
	if projectile.has_method("setup"):
		projectile.call("setup", aim, damage, homing)
	if player:
		projectile.global_position = player.global_position + Vector3(0, 0.45, 0)
	world_root.add_child(projectile)

func _on_enemy_destroyed(score_value: int, _world_pos: Vector3) -> void:
	game_state.call("add_score", score_value)
	if randf() < 0.75:
		_spawn_coin(_world_pos)

func _process_player_enemy_collisions() -> void:
	if not player or not game_state:
		return
	var can_take := true
	if player.has_method("can_take_damage"):
		can_take = bool(player.call("can_take_damage"))
	if not can_take:
		return

	for e in enemy_container.get_children():
		if not (e is Node3D):
			continue
		var enemy_radius := 0.55
		if e.has_method("get_hit_radius"):
			enemy_radius = float(e.call("get_hit_radius"))
		var d := player.global_position.distance_to(e.global_position)
		if d <= (player_hit_radius + enemy_radius):
			game_state.call("apply_damage", 1)
			if player.has_method("apply_hit_iframe"):
				player.call("apply_hit_iframe")
			break

func _spawn_coin(world_pos: Vector3) -> void:
	if COIN_SCENE == null:
		return
	var coin := COIN_SCENE.instantiate()
	if coin == null:
		return
	coin.global_position = world_pos + Vector3(0, 0.25, 0)
	if coin.has_signal("picked") and not coin.is_connected("picked", _on_coin_picked):
		coin.connect("picked", _on_coin_picked)
	coin_container.add_child(coin)

func _on_coin_picked(value: int) -> void:
	game_state.call("add_score", value)

func _process_spawning(delta: float) -> void:
	var score: int = int(game_state.get("score"))
	var tier := int(floor(float(score) / 500.0))
	var scale: float = clamp(0.78 + float(tier) * 0.12, 0.78, 2.4)

	var normal_rate: float = (0.95 + 0.017 * float(game_state.get("elapsed_seconds"))) * scale
	spawn_acc_normal += normal_rate * delta
	while spawn_acc_normal >= 1.0:
		spawn_acc_normal -= 1.0
		_spawn_enemy("normal", scale)

	if score >= 1000:
		var chaser_rate: float = 0.18 * scale
		spawn_acc_chaser += chaser_rate * delta
		while spawn_acc_chaser >= 1.0:
			spawn_acc_chaser -= 1.0
			_spawn_enemy("chaser", scale)

func _spawn_enemy(kind: String, scale: float) -> void:
	if ENEMY_SCENE == null or player == null:
		return
	var enemy := ENEMY_SCENE.instantiate()
	if enemy == null:
		return

	var angle := randf() * TAU
	var r := 11.8
	enemy.global_position = Vector3(cos(angle) * r, 0.6, sin(angle) * r)

	if kind == "chaser":
		if enemy.has_method("setup"):
			enemy.call("setup", "chaser", 2, randf_range(2.1, 3.0) * scale, 55, player)
	else:
		if enemy.has_method("setup"):
			enemy.call("setup", "normal", 1, randf_range(3.2, 6.0) * scale, 25, player)

	if enemy.has_signal("enemy_destroyed") and not enemy.is_connected("enemy_destroyed", _on_enemy_destroyed):
		enemy.connect("enemy_destroyed", _on_enemy_destroyed)

	enemy_container.add_child(enemy)

func roll_levelup_choices() -> void:
	var pool: Array[Dictionary] = [
		{"id": "move_speed", "label": "Swift Boots (+15% move speed)"},
		{"id": "fire_rate", "label": "Rapid Fire (+20% fire rate)"},
		{"id": "damage", "label": "Power Rounds (+1 damage)"},
		{"id": "dash_core", "label": "Dash Core (+25% dash regen)"},
		{"id": "max_hp", "label": "Vital Core (+1 max HP, heal +1)"},
	]
	if not bool(game_state.get("spread_shot")):
		pool.append({"id": "spread", "label": "Spread Shot (angled extra shots)"})
	if not bool(game_state.get("double_shot")):
		pool.append({"id": "double", "label": "Double Shot (burst follow-up shot)"})
	if not bool(game_state.get("homing_shots")):
		pool.append({"id": "homing", "label": "Homing Bullets"})

	levelup_choices.clear()
	levelup_cursor = 0
	while levelup_choices.size() < 3 and pool.size() > 0:
		var idx: int = randi() % pool.size()
		levelup_choices.append(pool[idx])
		pool.remove_at(idx)

func _buff_button_text(index: int) -> String:
	if index < 0 or index >= levelup_choices.size():
		return "—"
	return String(levelup_choices[index]["label"])

func _on_levelup_pick(index: int) -> void:
	var mode: int = int(game_state.get("mode"))
	if mode != 3:
		return
	if index < 0 or index >= levelup_choices.size():
		return

	var choice_id: String = String(levelup_choices[index]["id"])
	match choice_id:
		"move_speed":
			if player:
				player.set("move_speed", float(player.get("move_speed")) * 1.15)
		"fire_rate":
			game_state.set("fire_rate_mul", float(game_state.get("fire_rate_mul")) + 0.2)
		"damage":
			game_state.set("projectile_damage", int(game_state.get("projectile_damage")) + 1)
		"dash_core":
			game_state.set("dash_regen_mul", float(game_state.get("dash_regen_mul")) + 0.25)
		"max_hp":
			game_state.set("max_hearts", int(game_state.get("max_hearts")) + 1)
			game_state.set("hearts", min(int(game_state.get("max_hearts")), int(game_state.get("hearts")) + 1))
		"spread":
			game_state.set("spread_shot", true)
		"double":
			game_state.set("double_shot", true)
		"homing":
			game_state.set("homing_shots", true)
		_:
			pass

	levelup_choices.clear()
	game_state.call("set_mode", 1)
	game_state.call("save_persistent_state")

func _set_levelup_cursor(index: int) -> void:
	var mode: int = int(game_state.get("mode"))
	if mode != 3:
		return
	levelup_cursor = int(clamp(index, 0, max(levelup_choices.size() - 1, 0)))


func _fmt_int(v: int) -> String:
	return str(v)

