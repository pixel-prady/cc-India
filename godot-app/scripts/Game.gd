extends Control

@onready var board = $Board
@onready var timer_label = $Header/TimerLabel
@onready var lives_label = $Header/LivesLabel
@onready var submit_btn = $Controls/SubmitBtn
@onready var shuffle_btn = $Controls/ShuffleBtn
@onready var deselect_btn = $Controls/DeselectBtn
@onready var game_timer = $Timer

var words_data = []
var tile_buttons = []
var selected_tiles = []
var elapsed_seconds = 0

const TileButtonScene = preload("res://components/TileButton.tscn")

func _ready():
    GameManager.reset_game()
    GameManager.start_time_ms = Time.get_ticks_msec()
    
    game_timer.timeout.connect(_on_timer_tick)
    submit_btn.pressed.connect(_on_submit_pressed)
    shuffle_btn.pressed.connect(_on_shuffle_pressed)
    deselect_btn.pressed.connect(_on_deselect_pressed)
    
    _generate_board()

func _generate_board():
    var puzzle = GameManager.today_puzzle
    for cat in puzzle.categories:
        for w in cat.words:
            words_data.append(w)
            
    words_data.shuffle()
    
    for w in words_data:
        var tile = TileButtonScene.instantiate()
        board.add_child(tile)
        tile.set_word(w)
        tile.toggled.connect(_on_tile_toggled.bind(tile))
        tile_buttons.append(tile)

func _on_tile_toggled(is_sel: bool, tile: Control):
    if is_sel:
        if selected_tiles.size() >= 4:
            tile.set_selected(false)
            return
        selected_tiles.append(tile)
    else:
        selected_tiles.erase(tile)
        
    submit_btn.disabled = selected_tiles.size() != 4

func _on_deselect_pressed():
    for t in selected_tiles:
        t.set_selected(false)
    selected_tiles.clear()
    submit_btn.disabled = true

func _on_shuffle_pressed():
    pass # In full implementation, reorder children randomly

func _on_submit_pressed():
    var guess_words = []
    for t in selected_tiles:
        guess_words.append(t.word)
    
    GameManager.guess_history.append(guess_words)
    
    var puzzle = GameManager.today_puzzle
    var matched_cat = null
    for cat in puzzle.categories:
        var cat_words = cat.words
        var is_match = true
        for gw in guess_words:
            if not gw in cat_words:
                is_match = false
                break
        if is_match:
            matched_cat = cat
            break
            
    if matched_cat != null:
        GameManager.solved_categories.append(matched_cat)
        for t in selected_tiles:
            t.animate_correct()
        selected_tiles.clear()
        submit_btn.disabled = true
        
        if GameManager.solved_categories.size() == 4:
            _game_won()
    else:
        GameManager.lives -= 1
        lives_label.text = "Lives: " + str(GameManager.lives)
        for t in selected_tiles:
            t.animate_wrong()
            t.set_selected(false)
        selected_tiles.clear()
        submit_btn.disabled = true
        
        if GameManager.lives <= 0:
            _game_lost()

func _on_timer_tick():
    elapsed_seconds += 1
    var m = elapsed_seconds / 60
    var s = elapsed_seconds % 60
    timer_label.text = "%02d:%02d" % [m, s]

func _game_won():
    game_timer.stop()
    GameManager.end_time_ms = Time.get_ticks_msec()
    var payload = {
        "puzzle_date": GameManager.puzzle_date,
        "start_time_ms": GameManager.start_time_ms,
        "end_time_ms": GameManager.end_time_ms,
        "guess_history": GameManager.guess_history
    }
    submit_btn.text = "Submitting..."
    var res = await API.submit_score(payload)
    if not res.has("error"):
        GameManager.current_score = res.score
        GameManager.current_rank = res.rank
    get_tree().change_scene_to_file("res://scenes/Win.tscn")

func _game_lost():
    game_timer.stop()
    get_tree().change_scene_to_file("res://scenes/Lose.tscn")
