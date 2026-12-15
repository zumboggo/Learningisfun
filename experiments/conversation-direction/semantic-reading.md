# First-pass conversation reading

Read a previously unseen two-person scene in its original language. Input consists of the unedited script, its cast and the registered set objects. Read the whole scene once. Identify one exact line on which a piece of information, a discrepancy or a joke first becomes available to the audience. Retain the speaker and the person whose understanding changes. Distinguish what the characters say from what their bodies can reveal. If the words support more than one account, report the ambiguity.

Return one JSON object containing `conversation.beats`. Use zero to four cards across the scene. Use the dialogue verbatim for each `at` field. Annotate only a motivated shift, with concrete short evidence in the original language or English. Record the person's `wants`, `knows`, `expects`, actual `outcome`, and what remains `unspoken` when justified. A card may distinguish `spoken`, `thought` and `behavior`. Supply `actor` and `listener` using the cast IDs. Select a `relation` from the following vocabulary.

| Relationship | Evidence to look for |
| --- | --- |
| contradiction | A public line coexists with a conflicting involuntary response. |
| correction | The receiver's previous interpretation changes with new information. |
| disclosure | Something personally consequential becomes knowable. |
| salience | Both characters' attention turns to one registered object. Name its exact set ID. |
| omission | Someone begins an intended question or thought and abandons it. |
| anticlimax | A credible expectation has been set up and the anticipated outcome is absent. |
| understatement | The meaning of a reply lands through delayed recognition or dry delivery. |
| solidarity | An offer accepts part of the other person's risk or burden. |

Use `confidence:"uncertain"` if identifying the beat or person would require invention. Optionally set `focus:"actor"` or `"listener"` when the relationship's default would direct the wrong person. Keep the characters’ existing seating, body orientation and object ownership. Use a registered object only when visible on the same reader beat. Do not specify movie effects or edit the dialogue. Use the original source text and this generic instruction alone. Do not inspect the independent answer key, automated cut, visual review or downstream test results before saving the first pass.
