story 2
variable Recorded = false hidden
variable Asked = false hidden
label opening
scene classroom
show Kevin curious left
show Mei happy right
camera two Kevin Mei cut
I: Mei drops her lunch cards. I help collect them before announcing my enormous ambition.
Kevin [proud]: By next Friday, I will make Nia laugh. In English. On purpose.
Mei [curious]: One laugh? Seven days? That is a very small world tour.
Kevin [happy]: If I manage it, you introduce me as Kevin, International Comedian.
Mei [happy]: If you don't, you help put away the club chairs.
I: Nia is visiting our community English club next Friday. I like talking with her, but my English conversations keep ending at “Fine, thanks.”
show Hepting curious center
camera wide
I: In the classroom book, I write: How can I sound like myself in English?
label taxi_arrival
I: A taxi rolls through the glowing classroom wall. Mei picks up the last card. Apparently my comedy career includes transport.
label taxi_departure
I: We board, fly over the soccer field, and cross a bright doorway into the community library. Our seven-day challenge begins here.
label friday
scene library
show Kevin proud left
show Mei curious right
camera two Kevin Mei cut
I: Friday, seven days to go. I translate a Chinese joke word by word. Mei listens politely. Dangerously politely.
Kevin [worried]: The last word sounds like another word. In Chinese.
Mei [confused]: Which one?
I: Three explanations later, I draw a diagram. Mei labels it. We have accidentally started a science project.
choice first_try
option explain "Try explaining the wordplay one more time." -> explain
option ask "Ask where Mei stopped following." -> ask ; Asked = true
option real "Try a funny thing that actually happened." -> real
label explain
Kevin [determined]: Imagine two words wearing the same hat.
Mei [curious]: I understand the hat. I still don't understand why the chicken is here.
Kevin [embarrassed]: The chicken may be innocent.
goto new_story
label ask
Mei [neutral]: I understood the events. I couldn't hear the matching sounds you meant.
Kevin [curious]: So you weren't missing a difficult word?
Mei [happy]: No. Your diagram is excellent, though.
goto new_story
label real
Kevin [happy]: Yesterday I bowed to a coat. I thought it was the club organiser.
Mei [curious]: Please explain how you got close enough to bow without noticing.
Kevin [embarrassed]: I was trying to look respectful instead of looking at the coat.
goto new_story
label new_story
Mei [happy]: Tell the coat story. I can picture that one.
I: That evening, I write it out. It begins, “Upon entering the establishment…” I have never said establishment in my life.
label saturday
scene library
show Kevin worried left
show Mei curious right
camera two Kevin Mei cut
I: Saturday. I read my impressive opening aloud. Halfway through, I need to breathe, check a word, and reconsider my entire personality.
Mei [neutral]: What happened first?
Kevin [neutral]: I walked in. I saw a coat. I thought it was a person.
Mei [happy]: I followed that.
I: We listen to a short English story from the club's practice collection. The speaker uses “At first,” “Then,” and “It turned out…”
choice phrases
option opening "Borrow At first to begin my own story." -> phrase_start
option ending "Try It turned out for the surprise." -> phrase_end
option clarify "Ask Mei to explain turned out with my coat." -> phrase_ask
label phrase_start
Kevin [curious]: At first, I thought the organiser was standing beside the door.
Mei [happy]: Now I know what you believed. What changed it?
goto sunday
label phrase_end
Kevin [happy]: It turned out the organiser was a coat.
Mei [laughing]: Was the organiser really a coat, or did you mistake a coat for him?
Kevin [happy]: Important difference. It turned out I was talking to a coat.
goto sunday
label phrase_ask
Mei [neutral]: You discovered what was really happening: it turned out you were talking to a coat.
Kevin [happy]: Excellent. A phrase for my future discoveries about furniture.
goto sunday
label sunday
I: Sunday. I shut my notebook and try the story aloud. Without the page, the middle disappears.
choice routine
option record "Record a short attempt and listen once." -> record ; Recorded = true
option friend "Tell Mei and ask what she pictures." -> friend
option cues "Use three cue words, then put them away." -> cues
label record
I: On my recording, I introduce the coat three times. It sounds as if we are close friends.
Kevin [curious]: One introduction. Then the bow.
Mei [happy]: Try again and see whether we reach it sooner.
goto monday
label friend
Mei [curious]: I picture a person carrying a coat. Where is the coat hanging?
Kevin [neutral]: On a stand by the door. I left that part out.
I: I tell it again. This time Mei points at exactly the right imaginary coat.
goto monday
label cues
I: I write DOOR, BOW, COAT. Then I cover the words and tell the story.
Kevin [relieved]: I forgot my fancy sentence, but I remembered what happened.
Mei [happy]: The coat survived without establishment.
goto monday
label monday
I: Monday. I practice for five minutes after lunch. Tuesday, I do it again. I change one confusing part each time.
Kevin [happy]: I don't need a new story every day. I need this one to reach another human.
Mei [neutral]: I can be that human. But please let me eat first.
label wednesday
scene library
show Kevin determined left
show Mei worried right
camera two Kevin Mei cut
I: Wednesday. I tell it faster. Mei raises a hand, but I race past her. I know all the words now. Surely this means I am good.
Mei [worried]: You lost me at the bow.
Kevin [frustrated]: But I practiced!
camera listener Mei cut
I: Mei lowers her hand. She puts her lunch card back in her pocket.
Mei [neutral]: I know. I still wanted to ask you something.
choice feedback
option question "Stop and hear her question." -> question ; Asked = true
option slow "Try the middle more slowly." -> slow
option worry "Admit I'm afraid practice isn't working." -> worry
label question
Kevin [curious]: Sorry. What did you want to ask?
Mei [curious]: Did you actually speak to the coat?
Kevin [embarrassed]: I said, Good evening. It was eight in the morning.
goto feedback_join
label slow
Kevin [neutral]: I bow. Then I say, Good evening.
Mei [curious]: Wait. Wasn't this before school?
Kevin [embarrassed]: Yes. My English and my eyes were both asleep.
goto feedback_join
label worry
Kevin [worried]: If I practice and still get stuck, what am I supposed to do?
Mei [neutral]: Let me ask my question. You might not need to start again.
Kevin [curious]: All right. What is it?
Mei [curious]: What did you say to the coat?
Kevin [embarrassed]: Good evening. At eight in the morning.
goto feedback_join
label feedback_join
camera two Kevin Mei cut
Mei [happy]: Keep that part! I wanted to hear it, not give you a grade.
I: I move my notebook between us. This time, when she starts speaking, I stop.
label thursday
I: Thursday. I can tell the story without reading. I still pause. I still change a sentence halfway through.
if Recorded == true -> recording_callback else practice_callback
label recording_callback
I: I compare two recordings. In the first, I never reach the bow. In today's, I do. Neither recording sounds like a film star.
goto friday_again
label practice_callback
I: Mei retells what happened. The door, the bow, the silent coat. She has the whole story now, even though my sentences are imperfect.
goto friday_again
label friday_again
scene library
show Kevin worried left
show Nia happy right
camera two Kevin Nia cut
I: Friday. Nia arrives at the club. My mouth goes dry. Seven days of practice are apparently hiding behind my teeth.
Nia [happy]: Mei says you have a story for me.
choice nerves
option honest "Tell her I'm nervous, then begin." -> honest
option short "Begin with my shortest opening." -> short
option invite "Ask her to stop me if anything is unclear." -> invite
label honest
Kevin [worried]: I've practiced this. Now I'm nervous.
Nia [happy]: Take your time. I have nowhere to be until the chairs need moving.
goto performance
label short
Kevin [neutral]: Last week, I bowed to a coat.
Nia [curious]: That is already more interesting than my week.
goto performance
label invite
Kevin [curious]: Will you stop me if something doesn't make sense?
Nia [happy]: Gladly. I have several questions about Mei's description of your diagram.
goto performance
label performance
I: I tell the coat story. I remember the morning. The bow. The polite greeting. Finally, I deliver my carefully prepared last line.
Kevin [proud]: It was the warmest welcome I ever received!
I: Nia smiles. She does not laugh. Somewhere behind me, a chair waits for its new employee.
Nia [curious]: Warm because it was a coat?
Kevin [embarrassed]: Yes. That's the joke.
Nia [neutral]: Ah. Sorry. What was the diagram about?
choice twist
option diagram "Tell her how the first joke needed a diagram." -> diagram
option week "Tell her what practicing was actually like." -> week
option admit "Admit how much work went into that one line." -> admit
label diagram
Kevin [happy]: My first joke needed three explanations and a diagram. Mei started labelling it.
Nia [curious]: Labelling what?
Kevin [happy]: A chicken. By the end, I think it wanted extra English lessons.
goto laughter
label week
Kevin [happy]: On Sunday my story had no middle. On Monday I nearly introduced the coat as a family member.
Nia [curious]: Does it have a name?
Kevin [happy]: Not yet. We're trying to keep things professional.
goto laughter
label admit
Kevin [happy]: Seven days for one line. At one point I used establishment. I couldn't pronounce my own location.
Nia [curious]: Where were you?
Kevin [happy]: In a library, looking up how to enter a building I was already inside.
goto laughter
label laughter
react Nia laugh
Nia [laughing]: Wait. Start with the diagram. Tell me everything.
camera listener Kevin cut
I: I look down at my carefully folded notes. None of this is written there.
camera two Kevin Nia cut
Kevin [happy]: At first, I thought I needed a very clever joke. Then Mei met the chicken.
I: Nia laughs again. I pause to let her ask a question. The phrases I practiced fit this story, too.
if Asked == true -> asked_callback else listening_callback
label asked_callback
I: This time I ask which part needs explaining before reaching for an imaginary diagram.
goto finish
label listening_callback
I: I listen to her question all the way through. We build the next part together.
goto finish
label finish
show Mei happy center
camera wide
Mei [proud]: Kevin, International Comedian.
Nia [happy]: Next week, I have a story about a very unfortunate birthday cake. Can you help me practice?
Kevin [happy]: Five minutes after lunch?
I: We put away the chairs together anyway. Then the taxi takes Mei and me home.
scene classroom
show Kevin happy left
show Hepting curious right
camera two Kevin Hepting cut
Hepting [curious]: Did your joke work?
Kevin [happy]: No. But I had a conversation I wanted to have.
I: Under my question in the book, I write three words: lunch, Nia, cake. I already want to hear what happens next.
end
