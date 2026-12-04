import assert from "node:assert/strict"
import { coinBaseValue, collectCoin, createState, grandWin, hitObstacle, setMultiplier } from "./economy.ts"

const early = coinBaseValue(0.1)
const late = coinBaseValue(0.8)
assert.ok(early >= 0.2 && early <= 5, `early coin value ${early}`)
assert.ok(late > coinBaseValue(0.3), `late coin value ${late}`)
assert.ok(coinBaseValue(1) >= 250, `finish coin value ${coinBaseValue(1)}`)

const state = createState()
assert.equal(state.balance, 1)
assert.equal(state.multiplier, 1)
setMultiplier(state, 10)
assert.equal(state.multiplier, 10)
setMultiplier(state, 99)
assert.equal(state.multiplier, 10)

const gained = collectCoin(state, 0.5)
assert.ok(gained > 0)
assert.ok(state.balance > 1)
hitObstacle(state)
assert.equal(state.multiplier, 1)
assert.equal(state.coinStreak, 0)

const winner = createState()
winner.balance = 2250
assert.equal(grandWin(winner), 22500)

console.log("economy checks passed")
