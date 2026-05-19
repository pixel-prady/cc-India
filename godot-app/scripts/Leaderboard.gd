extends Control

@onready var list = $VBoxContainer/ScrollContainer/List
@onready var home_btn = $VBoxContainer/HomeBtn

func _ready():
    home_btn.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/Home.tscn"))
    _load_leaderboard()

func _load_leaderboard():
    var date = GameManager.puzzle_date
    if date == "":
        var time = Time.get_date_dict_from_system()
        date = "%04d-%02d-%02d" % [time.year, time.month, time.day]
    
    var res = await API.get_leaderboard(date)
    if res.has("top10"):
        for row in res.top10:
            var label = Label.new()
            label.text = str(row.rank) + ". " + row.display_name + " - Score: " + str(row.score)
            label.add_theme_color_override("font_color", Color(0.1, 0.1, 0.1))
            label.add_theme_font_size_override("font_size", 36)
            list.add_child(label)
