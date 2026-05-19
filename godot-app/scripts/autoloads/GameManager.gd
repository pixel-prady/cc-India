extends Node

var today_puzzle: Dictionary = {}
var start_time_ms: int = 0
var end_time_ms: int = 0
var guess_history: Array = []
var lives: int = 4
var solved_categories: Array = []
var current_score: int = 0
var current_rank: int = 0
var puzzle_date: String = ""

func reset_game():
    start_time_ms = 0
    end_time_ms = 0
    guess_history = []
    lives = 4
    solved_categories = []
    current_score = 0
    current_rank = 0
