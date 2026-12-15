story 2
label overdue
scene entrance
show Lin neutral at left_jamb
show Jordan neutral at right_jamb
camera two Lin Jordan cut
Jordan: Four hundred and two days. That's a club record.
Lin: What's the fine?
Jordan: One true sentence. Mrs. Gu paid hers with “I skipped the map pages.”
Lin: Does the sentence have to be mine?
choice fee
option borrow "Try to borrow a truth." -> borrowed
option pay "Pay with a number." -> number
label borrowed
Lin: Could I use Mrs. Gu's? Those maps really are terrible.
Jordan: Then we'd have to put both your names on her expedition.
goto doorway
label number
Lin: Four hundred and two is more than four hundred and one.
Jordan: Ouch. Mathematically you've got us.
goto doorway
label doorway
Jordan: Come inside. The book can wait for a better sentence.
end
