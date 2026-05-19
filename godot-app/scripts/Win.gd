extends Control

@onready var score_label = $VBoxContainer/ScoreLabel
@onready var rank_label = $VBoxContainer/RankLabel
@onready var home_btn = $VBoxContainer/HomeBtn
@onready var leaderboard_btn = $VBoxContainer/LeaderboardBtn

func _ready():
    score_label.text = "Score: " + str(GameManager.current_score)
    rank_label.text = "Rank: " + str(GameManager.current_rank)
    home_btn.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/Home.tscn"))
    leaderboard_btn.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/Leaderboard.tscn"))
