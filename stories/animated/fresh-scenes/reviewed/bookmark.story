story 2
label return
scene library
show Lin neutral at reading_table
show Yeyul neutral at reader
camera wide cut
place Yeyul at room_center
look Yeyul Lin
look Lin at book
Lin: You can put the book back now.
camera two Lin Yeyul over 0.6
# acting Yeyul search-memory subtle
Yeyul: Your father always asked me to keep it here on Fridays.
look Lin down
# acting Lin recover-composure subtle
# acting Yeyul lean-in subtle
Lin: I know. I came last Friday too. I got as far as the door.
camera wide over 0.6
object book pickup Lin
look Lin at book
# acting Lin fading-smile subtle
I: I lift the book. There's a dent in the cover where Dad used to press his thumb.
Yeyul: Would you like me to take his name off the card?
choice answer
option leave "Leave the name." -> name
option add "Ask for another line." -> space
label name
Lin: Could you leave him there a little longer?
look Yeyul Lin
# acting Yeyul lean-in subtle
Yeyul: My pencil has an excellent eraser. We can wait.
goto friday
label space
Lin: Is there room for two?
Yeyul: If I write small.
goto friday
label friday
camera medium Lin over 0.6
look Lin at book
# acting Lin quiet-disappointment subtle
Lin: I don't know what happens after page forty.
camera two Lin Yeyul over 0.65
look Yeyul Lin
look Lin Yeyul
# acting Yeyul recover-composure subtle
Yeyul: Neither do I.
Lin: Are you here on Fridays?
look Yeyul Lin
# acting Yeyul reluctant-agreement subtle
# acting Lin recover-composure subtle
Yeyul: I'll get the other chair.
end
