extends Node

const SAVE_PATH = "user://connections_save.json"
var _data: Dictionary = {}

func _ready():
    _load_data()

func _load_data():
    if FileAccess.file_exists(SAVE_PATH):
        var file = FileAccess.open(SAVE_PATH, FileAccess.READ)
        var content = file.get_as_text()
        var json = JSON.new()
        if json.parse(content) == OK:
            if typeof(json.data) == TYPE_DICTIONARY:
                _data = json.data

func _save_data():
    var file = FileAccess.open(SAVE_PATH, FileAccess.WRITE)
    file.store_string(JSON.stringify(_data))

func get_value(key: String, default_value = null):
    if _data.has(key):
        return _data[key]
    return default_value

func set_value(key: String, value):
    _data[key] = value
    _save_data()

func delete_value(key: String):
    if _data.has(key):
        _data.erase(key)
        _save_data()
