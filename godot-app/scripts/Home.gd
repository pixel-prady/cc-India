extends Control

@onready var date_label = $VBoxContainer/DateLabel
@onready var status_label = $VBoxContainer/StatusLabel
@onready var play_btn = $VBoxContainer/PlayBtn
@onready var leaderboard_btn = $VBoxContainer/LeaderboardBtn
@onready var profile_btn = $VBoxContainer/ProfileBtn

func _ready():
    play_btn.pressed.connect(_on_play_pressed)
    leaderboard_btn.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/Leaderboard.tscn"))
    profile_btn.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/Profile.tscn"))
    _load_puzzle()

func _load_puzzle():
    var res = await API.get_today_puzzle()
    if res.has("error"):
        status_label.text = "Error: " + res.error
    else:
        var puzzle = res.puzzle
        date_label.text = puzzle.puzzle_date
        
        if res.has("already_played") and res.already_played:
            status_label.text = "You already played today!\nScore: " + str(res.score.score)
        else:
            GameManager.today_puzzle = puzzle
            GameManager.puzzle_date = puzzle.puzzle_date
            status_label.text = "Puzzle available!"
            play_btn.visible = true

func _on_play_pressed():
    get_tree().change_scene_to_file("res://scenes/Game.tscn")
