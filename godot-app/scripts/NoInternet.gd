extends Control

@onready var retry_btn = $VBoxContainer/RetryBtn

func _ready():
    retry_btn.pressed.connect(_on_retry)

func _on_retry():
    get_tree().change_scene_to_file("res://scenes/Splash.tscn")
