extends Node

var jwt_token: String = ""
var user_profile: Dictionary = {}
var is_logged_in: bool = false

func _ready():
    jwt_token = get_jwt()
    if jwt_token != "":
        is_logged_in = true

func get_jwt() -> String:
    return Store.get_value("jwt_token", "")

func save_jwt(token: String):
    Store.set_value("jwt_token", token)
    jwt_token = token
    is_logged_in = true

func logout():
    Store.delete_value("jwt_token")
    jwt_token = ""
    user_profile = {}
    is_logged_in = false
