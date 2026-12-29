extends SceneTree

var failures: int = 0


func expect(condition: bool, label: String) -> void:
	if not condition:
		failures += 1
		push_error(label)


func _initialize() -> void:
	var reading: ClockTrial = ClockTrial.new("hall")
	expect(reading.strike(0) == ClockTrial.Event.BOOK, "catch first book")
	expect(reading.strike(0) == ClockTrial.Event.MISS and reading.count == 1, "unique catches")
	expect(reading.advance(31.99) == ClockTrial.Event.WAIT, "within 32 seconds")
	expect(reading.advance(0.01) == ClockTrial.Event.LOST, "library timer")
	expect(reading.strike(2) == ClockTrial.Event.WAIT, "no catches after expiry")
	var moon: ClockTrial = ClockTrial.new("stars")
	expect(moon.strike(0) == ClockTrial.Event.WAIT, "moon must be lifted")
	for level: int in range(3):
		moon.lifted = true
		moon.advance(ClockTrial.HEIGHTS[level] / 0.49)
		expect(moon.aligned(), "alignment")
		moon.strike(0)
		expect(moon.level == level + 1, "turn")
		moon.advance(1.7)
	expect(moon.finished and moon.won, "three rings")
	for i: int in range(50):
		var melody: ClockTrial = ClockTrial.new("bells")
		for level: int in range(3):
			expect(melody.notes.size() == level + 3, "melody length")
			var heard: Array[int] = []
			while melody.demonstration > 0:
				if melody.advance(0.08) == ClockTrial.Event.NOTE:
					heard.append(melody.highlight)
			expect(heard == melody.notes, "recognise by sound")
			for n: int in range(1, heard.size()):
				expect(heard[n - 1] != heard[n], "no repetitions")
			expect(melody.strike((heard[0] + 1) % 3) == ClockTrial.Event.WRONG, "wrong note")
			expect(melody.strike(heard[0]) == ClockTrial.Event.WAIT, "listen before striking")
			melody.advance(6)
			for note: int in heard:
				melody.strike(note)
		expect(melody.won, "bell seal")
	print("Lunar clock failures ", failures)
	quit(0 if failures == 0 else 1)
