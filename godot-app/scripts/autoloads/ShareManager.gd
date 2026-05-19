extends Node

const COLOR_MAP = {
    0: "🟩", # Green
    1: "🟨", # Amber
    2: "🟦", # Blue
    3: "🟪", # Pink
    "wrong": "⬛" # Fallback if word not found
}

func get_share_text() -> String:
    var puzzle = GameManager.today_puzzle
    var date = GameManager.puzzle_date
    var text = "Connections India - " + date + "\n"
    
    var word_difficulty = {}
    if puzzle and puzzle.has("categories"):
        for cat in puzzle.categories:
            for w in cat.words:
                word_difficulty[w] = cat.difficulty
                
    for guess in GameManager.guess_history:
        var line = ""
        for w in guess:
            if word_difficulty.has(w):
                line += COLOR_MAP[word_difficulty[w]]
            else:
                line += COLOR_MAP["wrong"]
        text += line + "\n"
        
    text += "\nCan you beat my score? Play at connections.india"
    return text

func share_to_whatsapp():
    var text = get_share_text()
    var url = "whatsapp://send?text=" + text.uri_encode()
    OS.shell_open(url)
