extends Control

@onready var phone_input = $VBoxContainer/PhoneInput
@onready var otp_input = $VBoxContainer/OtpInput
@onready var action_btn = $VBoxContainer/ActionBtn
@onready var error_label = $VBoxContainer/ErrorLabel

var is_otp_sent = false
var phone_number = ""

func _ready():
    action_btn.pressed.connect(_on_action_pressed)

func _on_action_pressed():
    error_label.text = ""
    action_btn.disabled = true
    
    if not is_otp_sent:
        phone_number = phone_input.text.strip_edges()
        if phone_number.length() < 10:
            error_label.text = "Invalid phone number"
            action_btn.disabled = false
            return
            
        var res = await API.send_otp(phone_number)
        if res.has("error"):
            error_label.text = res.error
        else:
            is_otp_sent = true
            phone_input.visible = false
            otp_input.visible = true
            action_btn.text = "Verify OTP"
            
    else:
        var otp = otp_input.text.strip_edges()
        var res = await API.verify_otp(phone_number, otp)
        if res.has("error"):
            error_label.text = res.error
        else:
            if res.has("token"):
                AuthManager.save_jwt(res.token)
                get_tree().change_scene_to_file("res://scenes/Splash.tscn")
            else:
                error_label.text = "Login failed"
                
    action_btn.disabled = false
