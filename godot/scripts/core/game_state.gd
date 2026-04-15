extends Node

enum GameMode {
	MENU,
	PLAYING,
	PAUSED,
	LEVELUP,
	GAMEOVER,
}

signal mode_changed(next_mode: int)
signal score_changed(next_score: int)

const SAVE_PATH := "user://club_fight.cfg"

var mode: int = GameMode.MENU
var score: int = 0
var best_score: int = 0
var elapsed_seconds: float = 0.0

var hearts: int = 3
var max_hearts: int = 3
var dash_charges: int = 3
var dash_regen_mul: float = 1.0
var fire_rate_mul: float = 1.0
var projectile_damage: int = 1
var spread_shot: bool = false
var double_shot: bool = false
var homing_shots: bool = false
var master_volume_db: float = 0.0
var milestone_1000_claimed: int = 0
var milestone_2000_claimed: int = 0

func _ready() -> void:
	load_persistent_state()

func reset_run() -> void:
	set_mode(GameMode.PLAYING)
	score = 0
	elapsed_seconds = 0.0
	# Reset run-specific upgrades back to baseline.
	max_hearts = 3
	hearts = max_hearts
	dash_charges = 3
	dash_regen_mul = 1.0
	fire_rate_mul = 1.0
	projectile_damage = 1
	spread_shot = false
	double_shot = false
	homing_shots = false
	milestone_1000_claimed = 0
	milestone_2000_claimed = 0
	score_changed.emit(score)

func tick(delta: float) -> void:
	if mode != GameMode.PLAYING:
		return
	elapsed_seconds += delta
	# Phase 1 placeholder scoring so state transitions can be tested.
	add_score(int(delta * 10.0))

func set_mode(next_mode: int) -> void:
	if mode == next_mode:
		return
	mode = next_mode
	mode_changed.emit(mode)

func add_score(amount: int) -> void:
	if amount <= 0:
		return
	score += amount
	var old_best := best_score
	if score > best_score:
		best_score = score
	if best_score != old_best:
		save_persistent_state()
	score_changed.emit(score)

func heal_to_full() -> void:
	hearts = max_hearts

func apply_damage(amount: int) -> void:
	if amount <= 0:
		return
	hearts = max(0, hearts - amount)
	if hearts <= 0:
		set_mode(GameMode.GAMEOVER)

func can_claim_1000_milestone() -> bool:
	var tier := int(floor(float(score) / 1000.0))
	return tier > milestone_1000_claimed

func claim_1000_milestone() -> void:
	milestone_1000_claimed = int(floor(float(score) / 1000.0))

func can_claim_2000_heal() -> bool:
	var tier := int(floor(float(score) / 2000.0))
	return tier > milestone_2000_claimed

func claim_2000_heal() -> void:
	milestone_2000_claimed = int(floor(float(score) / 2000.0))
	heal_to_full()

func mode_name() -> String:
	match mode:
		GameMode.MENU:
			return "MENU"
		GameMode.PLAYING:
			return "PLAYING"
		GameMode.PAUSED:
			return "PAUSED"
		GameMode.LEVELUP:
			return "LEVELUP"
		GameMode.GAMEOVER:
			return "GAMEOVER"
		_:
			return "UNKNOWN"

func load_persistent_state() -> void:
	var cfg := ConfigFile.new()
	var err := cfg.load(SAVE_PATH)
	if err != OK:
		return
	best_score = int(cfg.get_value("profile", "best_score", best_score))
	master_volume_db = float(cfg.get_value("settings", "master_volume_db", master_volume_db))
	if AudioServer.get_bus_count() > 0:
		AudioServer.set_bus_volume_db(0, master_volume_db)

func save_persistent_state() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("profile", "best_score", best_score)
	cfg.set_value("settings", "master_volume_db", master_volume_db)
	cfg.save(SAVE_PATH)

