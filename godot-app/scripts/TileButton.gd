extends Control

signal toggled(is_selected)

@onready var bg = $Bg
@onready var border = $Border
@onready var label = $Label
@onready var button = $Button

var word: String = ""
var is_selected: bool = false
var original_scale: Vector2 = Vector2.ONE
var is_solved: bool = false

# Colors
const COL_DEFAULT_BG = Color("#F5F5F5")
const COL_DEFAULT_BORDER = Color("#DDDDDD")
const COL_DEFAULT_TEXT = Color("#1A1A1A")

const COL_SELECTED_BG = Color("#EEEDFE")
const COL_SELECTED_BORDER = Color("#534AB7")
const COL_SELECTED_TEXT = Color("#3C3489")

const COL_WRONG_BG = Color("#FCEBEB")
const COL_WRONG_BORDER = Color("#E24B4A")

func _ready():
    button.pressed.connect(_on_button_pressed)
    pivot_offset = size / 2.0
    original_scale = scale
    _update_visuals()

func set_word(w: String):
    word = w
    if label:
        label.text = word

func _on_button_pressed():
    if is_solved: return
    is_selected = !is_selected
    _update_visuals()
    _animate_tap()
    toggled.emit(is_selected)

func set_selected(selected: bool):
    if is_solved: return
    is_selected = selected
    _update_visuals()

func _update_visuals():
    if is_selected:
        bg.color = COL_SELECTED_BG
        border.color = COL_SELECTED_BORDER
        label.add_theme_color_override("font_color", COL_SELECTED_TEXT)
    else:
        bg.color = COL_DEFAULT_BG
        border.color = COL_DEFAULT_BORDER
        label.add_theme_color_override("font_color", COL_DEFAULT_TEXT)

func _animate_tap():
    var tween = create_tween()
    tween.tween_property(self, "scale", original_scale * 1.05, 0.05)
    tween.tween_property(self, "scale", original_scale, 0.05)

func animate_wrong():
    # Flash red and shake
    bg.color = COL_WRONG_BG
    border.color = COL_WRONG_BORDER
    
    var tween = create_tween()
    var start_pos = position
    tween.tween_property(self, "position", start_pos + Vector2(-12, 0), 0.05)
    tween.tween_property(self, "position", start_pos + Vector2(12, 0), 0.05)
    tween.tween_property(self, "position", start_pos + Vector2(-8, 0), 0.05)
    tween.tween_property(self, "position", start_pos + Vector2(8, 0), 0.05)
    tween.tween_property(self, "position", start_pos, 0.05)
    
    await tween.finished
    # Revert visuals if still selected
    _update_visuals()

func animate_correct(delay_idx: float = 0.0):
    is_solved = true
    var tween = create_tween()
    tween.tween_interval(delay_idx * 0.05) # Stagger
    tween.tween_property(self, "scale", original_scale * 1.08, 0.07)
    tween.tween_property(self, "scale", original_scale, 0.08)
    tween.tween_property(self, "modulate:a", 0.0, 0.3)
