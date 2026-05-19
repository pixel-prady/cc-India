extends Control

@onready var home_btn = $VBoxContainer/HomeBtn

func _ready():
    home_btn.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/Home.tscn"))
