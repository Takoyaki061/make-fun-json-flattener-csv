# Fastest Nested JSON Flattener to Dotted CSV

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/Takoyaki061/make-fun-json-flattener-csv/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/Takoyaki061/make-fun-json-flattener-csv/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Entry for the make.fun bounty [Fastest Nested JSON Flattener to Dotted CSV](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce).

`main.ts` (Node.js 22, standard library only) reads the JSON array of objects
from `/input/<id>.in`, flattens nested objects into dotted column names,
sorts the columns in JavaScript's default string order, and writes the CSV
table to `/output/<id>.out` with LF line ends and quoting only where needed.

Approach: native `JSON.parse`, then a single walk over a key trie so each
distinct key path is resolved to its column once instead of rebuilding dotted
names per row. Cells are converted and CSV-quoted during that walk. Sparse
rows are emitted as their few cells sorted by column and joined by comma
runs; dense rows use a placed array join.
