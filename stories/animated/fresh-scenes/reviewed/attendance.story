story 2
label register
scene class
show Kevin neutral at note_reader
show Mei neutral at friend_desk
camera wide cut
orient Kevin three-quarter
look Kevin Mei
# acting Kevin embarrassed-pride subtle
Kevin: Thirty names. I took attendance without interrupting a single person.
Mei: A perfect morning for the thirty-first person.
Kevin: Which person?
camera two Mei Kevin over 0.6
look Mei at note
# acting Mei deadpan subtle
Mei: The one holding the list.
camera wide over 0.5
object note pickup Kevin
look Kevin at note
# acting Kevin instant-regret
I: I pick up the slip. My name is on the back, under ABSENT.
choice response
option evidence "Offer proof that I'm here." -> prove
option system "Defend the system." -> defend
label prove
Kevin: I can produce two eyewitnesses.
Mei: You can produce one. I'm not counting you twice.
goto fix
label defend
Kevin: The system kept me from giving myself special treatment.
Mei: Very fair. You may want to tell your mother.
goto fix
label fix
look Kevin down
# acting Kevin recover-composure subtle
# acting Mei lean-in subtle
Kevin: Can I just put myself down as late?
Mei: What time did you arrive?
camera two Kevin Mei over 0.5
look Kevin Mei
# acting Kevin deadpan subtle
# acting Mei suppress-laugh subtle
Kevin: Before me, apparently.
end
