story 2
label return
scene library
show Lin neutral at reading_table
show Yeyul neutral at reader
camera wide cut
Lin: You can put the book back now.
Yeyul: Your father always asked me to keep it here on Fridays.
Lin: I know. I came last Friday too. I got as far as the door.
I: I lift the book. There's a dent in the cover where Dad used to press his thumb.
Yeyul: Would you like me to take his name off the card?
choice answer
option leave "Leave the name." -> name
option add "Ask for another line." -> space
label name
Lin: Could you leave him there a little longer?
Yeyul: My pencil has an excellent eraser. We can wait.
goto friday
label space
Lin: Is there room for two?
Yeyul: If I write small.
goto friday
label friday
Lin: I don't know what happens after page forty.
Yeyul: Neither do I.
Lin: Are you here on Fridays?
Yeyul: I'll get the other chair.
end
