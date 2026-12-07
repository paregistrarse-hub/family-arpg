import test from 'node:test'
import assert from 'node:assert/strict'
import { VILLAGE_ALPHA as V } from '../src/content/village-alpha.ts'
import { buyPrice, sellPrice, upgradePrice, debitGold, creditGold, goldReward, type PricedRarity } from '../src/domain/village-pricing.ts'

test('merchant prices are integral and never permit buying and reselling for profit', () => {
  for (const rarity of Object.keys(V.merchant.rarityMultiplier) as PricedRarity[]) {
    for (let level = 1; level <= 50; level++) {
      const item = { level, rarity }
      assert.ok(Number.isInteger(buyPrice(item)))
      assert.ok(sellPrice(item) >= 1 && sellPrice(item) < buyPrice(item))
      if (level > 1) assert.ok(buyPrice(item) > buyPrice({ ...item, level: level - 1 }))
    }
  }
  assert.equal(buyPrice({ level: 1, rarity: 'common' }), 17)
  assert.equal(sellPrice({ level: 1, rarity: 'common' }), 5)
  assert.throws(() => buyPrice({ level: 0, rarity: 'common' }))
  assert.throws(() => buyPrice({ level: 1, rarity: 'unknown' as PricedRarity }))
})
test('gold arithmetic rejects insufficient balances, invalid amounts and overflow', () => {
  assert.equal(debitGold(17, 17), 0)
  assert.equal(creditGold(0, goldReward('victory')), 25)
  assert.throws(() => debitGold(3, 4))
  assert.throws(() => debitGold(3, -1))
  assert.throws(() => creditGold(V.maxGold, 1))
  assert.throws(() => creditGold(0, 0.1))
  assert.throws(() => debitGold(NaN, 1))
  assert.throws(() => goldReward('unknown' as never))
})
test('optional forge costs increase with upgrade and stop at +5', () => {
  for (let step = 1; step < 5; step++) assert.ok(upgradePrice(1, step) > upgradePrice(1, step - 1))
  assert.throws(() => upgradePrice(1, 5))
  assert.throws(() => upgradePrice(0, 0))
})
