story 2
label practice
scene interview
ambience hall
show Kevin worried at entry_left
show Mei neutral at interviewer
look Mei Kevin
look Kevin at visitor_chair
camera wide cut
I: Last Monday a new kid ate his lunch standing up. By the time I'd cleared a chair, he'd finished his noodles.
look Kevin Mei
Kevin: One empty place at each club table. That's all I'm asking the council for. I can explain it in twelve seconds.
Mei: You've spent four minutes outside an empty room.
# acting Kevin feign-innocence subtle
Kevin: I have twelve very good seconds.
# acting Mei recover-composure subtle
Mei: Whatever happens, don't look nervous.
# gesture find-footing
react Kevin shrug
I: A minute ago I knew how to sit down.
chair Kevin visitor_chair sit exhausted from left
Mei: That's a convincing argument for sending you home early.
chair Kevin visitor_chair stand relaxed from left
Kevin: Good. Too casual. I felt that one go.
choice rehearsal
option official "Try the chair as if you already have the job." -> official
option polite "Try to take up as little room as possible." -> polite
label official
chair Kevin visitor_chair sit confident from left
# acting Mei polite-disbelief subtle
Mei: Am I supposed to stand until you give me permission?
Kevin: You may carry on with your sandwich.
goto practice_end
label polite
chair Kevin visitor_chair sit nervous from left
# acting Mei suppress-laugh subtle
Mei: Kevin. Nobody has your test results.
Kevin: Oh, good. What did I come in for?
goto practice_end
label practice_end
chair Kevin visitor_chair stand relaxed from left
look Kevin Mei
Mei: Try this. Forget the panel. It's Monday. I'm the kid with the noodles.
look Kevin at visitor_chair
chair Kevin visitor_chair sit relaxed from left
Kevin: There's room here. Put your tray down first, I'll get your bag.
# acting Mei genuine-delight subtle
Mei: There. Tell him that.
label interview
scene interview
ambience none
show Kevin worried at entry_left
show Hepting neutral at interviewer
look Kevin Hepting
look Hepting Kevin
camera wide cut
Hepting: Come in, Kevin. Please, take a seat.
chair Kevin visitor_chair hesitate nervous from left
I: My knees are waiting for instructions. Unfortunately, I am in charge.
# acting Hepting lean-in subtle
Hepting: Would you like me to move the chair?
choice trouble
option honest "Tell him what your knees are waiting for." -> knees
option purpose "Tell him why you keep noticing the chair." -> noodles
label knees
# acting Kevin nervous-smile subtle
Kevin: I practised sitting. There was a version I liked. I can't remember how it ends.
# acting Hepting suppress-laugh subtle
Hepting: I'll refrain from taking minutes.
goto admission
label noodles
look Kevin at visitor_chair
Kevin: From this side of the table you can see the empty chair. From the door you mostly see the people who might say no.
look Hepting at visitor_chair
Hepting: I'd been looking at it from here.
goto admission
label admission
look Kevin Hepting
look Hepting Kevin
# acting Kevin recover-composure subtle
Kevin: I'm nervous. I really want that kid to come back on Friday.
# acting Hepting embarrassed-pride subtle
Hepting: Before my first teaching interview, I practised shaking hands with a doorknob.
# acting Kevin sudden-realization subtle
Kevin: Did it go well?
Hepting: My sister opened the door. I followed it halfway into the bathroom.
chair Kevin visitor_chair sit relaxed from left
I: I want to know what his sister said. By the time I ask, I'm sitting down.
chair Kevin visitor_chair lean relaxed from left
Kevin: At lunch, someone on the inside could pull out the spare chair. That's better than a sign, isn't it?
look Hepting Kevin
# acting Hepting genuine-delight subtle
Hepting: Could you show the other club captains on Friday?
# acting Kevin embarrassed-pride subtle
Kevin: Yes. And I sat down.
Hepting: You did.
look Kevin Hepting
Hepting: Wonderful. Now, would you mind standing up and telling me a little about yourself?
look Kevin at visitor_chair
# acting Kevin deadpan subtle
I: I look at the chair. We were getting on so well.
end
