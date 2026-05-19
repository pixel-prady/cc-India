extends Control

@onready var label = $Label

func _ready():
    # Simulate a small delay for splash screen
    await get_tree().create_timer(1.0).timeout
    _check_auth()

func _check_auth():
    if AuthManager.is_logged_in:
        # Check if JWT is still valid by fetching profile
        var result = await API.get_my_profile()
        if result.has("error"):
            AuthManager.logout()
            get_tree().change_scene_to_file("res://scenes/Login.tscn")
        else:
            AuthManager.user_profile = result
            get_tree().change_scene_to_file("res://scenes/Home.tscn")
    else:
        get_tree().change_scene_to_file("res://scenes/Login.tscn")
