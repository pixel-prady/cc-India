extends Control

@onready var info_label = $VBoxContainer/InfoLabel
@onready var upi_input = $VBoxContainer/UpiInput
@onready var save_btn = $VBoxContainer/SaveBtn
@onready var home_btn = $VBoxContainer/HomeBtn

func _ready():
    home_btn.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/Home.tscn"))
    save_btn.pressed.connect(_on_save_pressed)
    _load_profile()

func _load_profile():
    var res = await API.get_my_profile()
    if not res.has("error"):
        var user = res.user
        info_label.text = "Name: " + user.display_name + "\nPlayed: " + str(user.total_played) + " | Wins: " + str(user.total_wins)
        if user.upi_id:
            upi_input.text = user.upi_id

func _on_save_pressed():
    var payload = {"upi_id": upi_input.text.strip_edges()}
    var res = await API.update_profile(payload)
    if not res.has("error"):
        save_btn.text = "Saved!"
        await get_tree().create_timer(2.0).timeout
        save_btn.text = "Save Profile"
