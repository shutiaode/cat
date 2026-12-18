import AppKit
import Carbon

// Only the counter delta leaves this struct. The operating system does not count
// modifier-only transitions or auto-repeat as separate keyDown events.
struct StrikeCounter {
    private var previous: UInt32?
    static func read() -> UInt32 {
        CGEventSource.counterForEventType(.combinedSessionState, eventType: .keyDown)
    }

    mutating func sample(_ count: UInt32, paused: Bool) -> Int {
        defer { previous = paused ? nil : count }
        guard !paused, let previous else { return 0 }
        let delta = count &- previous
        // A counter reset, long suspend, or queue stall must not replay old activity.
        return delta <= 32 ? Int(delta) : 0
    }
}

// Optional global events arrive a few milliseconds before or after the counter.
// Reconcile counts without queuing physical key codes or double-playing taps.
struct KeyReconciliation {
    private var pending = 0
    private var start: TimeInterval = 0
    private var fallbackCutoff: TimeInterval = 0

    mutating func physical(now: TimeInterval, eventTime: TimeInterval) -> Bool {
        if eventTime <= fallbackCutoff { return false }
        if pending == 0 { start = now }
        pending -= 1
        return true
    }

    mutating func fallback(count: Int, now: TimeInterval) -> Int {
        if pending == 0, count > 0 { start = now }
        pending += count
        guard pending != 0, now - start > 0.075 else { return 0 }
        if pending > 0 { fallbackCutoff = now }
        defer { pending = 0 }
        return min(max(pending, 0), 32)
    }
}

func inputSelfTest() {
    var gate = StrikeCounter()
    precondition(gate.sample(12, paused: false) == 0)
    precondition(gate.sample(14, paused: false) == 2)
    precondition(gate.sample(101, paused: true) == 0)
    precondition(gate.sample(103, paused: false) == 0)
    precondition(gate.sample(104, paused: false) == 1)
    precondition(gate.sample(UInt32.max, paused: false) == 0)
    precondition(gate.sample(1, paused: false) == 2)
    precondition(gate.sample(0, paused: false) == 0)
    var match = KeyReconciliation()
    precondition(match.fallback(count: 1, now: 1) == 0)
    precondition(match.physical(now: 1.02, eventTime: 1.01))
    precondition(match.fallback(count: 0, now: 1.15) == 0)
    precondition(match.physical(now: 2.01, eventTime: 2.00))
    precondition(match.fallback(count: 1, now: 2.03) == 0)
    precondition(match.fallback(count: 0, now: 2.40) == 0)
    precondition(match.fallback(count: 2, now: 3.01) == 0)
    precondition(match.fallback(count: 0, now: 3.12) == 2)
    precondition(!match.physical(now: 3.14, eventTime: 3.01))
    print("PASS: aggregate delta, rollover, reset, secure-input pause, and event reconciliation")
}
