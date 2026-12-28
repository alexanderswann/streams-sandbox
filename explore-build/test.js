// node explore-build/test.js: which mode a page opens in, and what a link keeps
const assert = require("assert"), {first, clean, ON, OFF} = require("../docs/lexington_va/explore.js");
assert.equal(first("#37.8,-79.4,12&act=explore", "fish"), "explore");      // a link beats what is remembered
assert.equal(first("#37.8,-79.4,12&act=fish", "explore"), "fish");
assert.equal(first("#37.8,-79.4,12&type=S", "explore"), "fish");      // an old link opens in Fish
assert.equal(first("", "explore"), "explore");
assert.equal(first("", null), "fish");
assert.equal(first("", "junk"), "fish");
assert.equal(first("#37.8,-79.4,12&act=land", "explore"), "land");
assert.equal(first("", "land"), "land");
// Fish starts with no falls, drops or trails, and no mode turns on what it turns off
assert(!["falls", "trails", "best", "land"].some(k => ON.fish.includes(k)) && Object.keys(ON).every(m => !ON[m].some(k => OFF[m].includes(k))));
console.log("ok", clean("#37.8,-79.4,12&act=explore&mode=type"));
