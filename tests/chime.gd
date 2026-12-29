extends SceneTree

var failures: int = 0


func _expect(condition: bool, what: String) -> void:
	if not condition:
		print("FAIL ", what)
		failures += 1


func _initialize() -> void:
	for i: int in range(120):
		var duel: EchoDuel = EchoDuel.new()
		duel.advance(60)
		_expect(duel.phase == EchoDuel.Phase.CHALLENGE, "wait for a reply")
		duel.start()
		for n: int in range(3):
			var duration: float = duel.flight()
			duel.advance(EchoDuel.CHARGE_TIME)
			if n == 0:
				duel.advance(duration)
			else:
				duel.cast((duel.symbol + 1) % 3)
			_expect(duel.phase == EchoDuel.Phase.HURT and duel.misses == n + 1, "one miss")
			_expect(duel.flight() > duration, "time bonus")
			_expect(not duel.cast(duel.symbol), "no second reply")
			duel.advance(1.42)
		_expect(duel.phase == EchoDuel.Phase.LOST, "lose with three cracks")
		duel.start()
		var last: int = -1
		for n: int in range(5):
			_expect(duel.symbol != last and duel.phase == EchoDuel.Phase.CHARGE, "alternate signs")
			last = duel.symbol
			_expect(not duel.cast(last), "early answer")
			duel.advance(EchoDuel.CHARGE_TIME)
			duel.advance(duel.flight() * 0.72)
			_expect(duel.cast(last) and duel.hits == n + 1, "one reply")
			_expect(is_equal_approx(duel.travel(), 0.72), "no jump on deflection")
			duel.advance(EchoDuel.RETURN_TIME * 0.5)
			_expect(is_equal_approx(duel.travel(), 0.36), "return animation")
			duel.advance(0.75)
		_expect(duel.phase == EchoDuel.Phase.VANISH, "bell release")
		duel.advance(EchoDuel.VANISH_TIME)
		_expect(duel.phase == EchoDuel.Phase.WON, "winner")
	for step: String in Progress.CHIME:
		var record: Progress = Progress.new(0)
		record.chime = step
		var loaded: Progress = Progress.decode(record.encode(), 0)
		_expect(loaded.chime == step, "progress " + step)
	print("120 echo duels, failures ", failures)
	quit(1 if failures else 0)
