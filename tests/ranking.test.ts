import test from "node:test";
import assert from "node:assert/strict";
import { score, weights, type Scores, type Mode } from "../lib/ranking.ts";
const full: Scores = {
  demand: 5,
  reach: 5,
  margin: 5,
  execution: 5,
  repeat: 5,
  trend: 5,
};
test("all ranking modes are normalized to 100 points", () => {
  for (const mode of Object.keys(weights) as Mode[]) {
    assert.equal(
      weights[mode].reduce((a, b) => a + b),
      100,
    );
    assert.equal(score(full, mode), 100);
    assert.equal(
      score(
        { demand: 0, reach: 0, margin: 0, execution: 0, repeat: 0, trend: 0 },
        mode,
      ),
      0,
    );
  }
});
test("paid demand can outweigh hype in business recommendations", () => {
  const paid = {
    demand: 5,
    reach: 4,
    margin: 4,
    execution: 4,
    repeat: 3,
    trend: 1,
  };
  const hype = {
    demand: 1,
    reach: 2,
    margin: 2,
    execution: 3,
    repeat: 3,
    trend: 5,
  };
  assert.ok(score(paid) > score(hype));
  assert.ok(score(hype, "trend") > score(hype, "balanced"));
});
test("recurring mode gives more weight to repeat purchases", () => {
  const repeat = {
    demand: 3,
    reach: 3,
    margin: 3,
    execution: 3,
    repeat: 5,
    trend: 3,
  };
  assert.ok(score(repeat, "recurring") > score(repeat, "first"));
});
