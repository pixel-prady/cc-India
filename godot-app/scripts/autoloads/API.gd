extends Node

const BASE_URL = "http://localhost:3000" # Development URL

signal request_completed(result)
signal request_failed(error)

func _get_headers() -> Array:
	var token = AuthManager.get_jwt()
	if token != "":
		return [
			"Content-Type: application/json",
			"Authorization: Bearer " + token
		]
	return ["Content-Type: application/json"]

func _make_request(url_path: String, method: int, payload: Dictionary = {}) -> Dictionary:
	var http_request = HTTPRequest.new()
	add_child(http_request)
	
	var error = OK
	if method == HTTPClient.METHOD_GET or method == HTTPClient.METHOD_DELETE:
		error = http_request.request(BASE_URL + url_path, _get_headers(), method)
	else:
		var body = JSON.stringify(payload)
		error = http_request.request(BASE_URL + url_path, _get_headers(), method, body)
		
	if error != OK:
		http_request.queue_free()
		return {"error": "Failed to initiate request"}
		
	var response = await http_request.request_completed
	http_request.queue_free()
	
	var res_code = response[1]
	var body_raw = response[3]
	var json = JSON.new()
	if json.parse(body_raw.get_string_from_utf8()) == OK:
		var data = json.data
		if res_code >= 200 and res_code < 300:
			return data
		else:
			if typeof(data) == TYPE_DICTIONARY and data.has("error"):
				return {"error": data["error"]}
			return {"error": "API Error " + str(res_code)}
	return {"error": "Invalid JSON response"}

func _http_get(url_path: String) -> Dictionary:
	return await _make_request(url_path, HTTPClient.METHOD_GET)

func _http_post(url_path: String, payload: Dictionary) -> Dictionary:
	return await _make_request(url_path, HTTPClient.METHOD_POST, payload)

func _http_put(url_path: String, payload: Dictionary) -> Dictionary:
	return await _make_request(url_path, HTTPClient.METHOD_PUT, payload)

func get_today_puzzle() -> Dictionary:
	return await _http_get("/api/puzzle/today")

func submit_score(payload: Dictionary) -> Dictionary:
	return await _http_post("/api/scores/submit", payload)

func get_leaderboard(date: String) -> Dictionary:
	return await _http_get("/api/leaderboard/" + date)

func get_my_profile() -> Dictionary:
	return await _http_get("/api/users/me")

func update_profile(data: Dictionary) -> Dictionary:
	return await _http_put("/api/users/me", data)

func login_google(id_token: String) -> Dictionary:
	return await _http_post("/api/auth/google", {"id_token": id_token})

func send_otp(phone: String) -> Dictionary:
	return await _http_post("/api/auth/phone/send-otp", {"phone": phone})

func verify_otp(phone: String, otp: String) -> Dictionary:
	return await _http_post("/api/auth/phone/verify-otp", {"phone": phone, "otp": otp})
