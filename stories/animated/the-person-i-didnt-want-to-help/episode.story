story 2
variable SharedSpace = false hidden
variable PublicReply = false hidden
variable Stayed = false hidden
label classroom
scene classroom
I: My hand rests on the Teaching Stone. How can I care for my own people without treating everyone else as less deserving? I write the question in the book.
label taxi_arrival
I: Light opens across the classroom wall. The taxi arrives. I climb in alone; my classmates stay behind.
label taxi_departure
I: We rise over the school field and enter a bright opening. Beyond it lies a dusty road.
label arrival
scene inn
show Ezra worried left
show Samaritan worried right
camera two Ezra Samaritan cut
I: At a roadside inn, Ezra puts a water jug into my hands. A traveller has arrived with an injured man. I have agreed to help until the evening deliveries.
Ezra: A Samaritan brought him. Some guests will object.
Samaritan: He needs somewhere to lie down. I have cleaned and bound his wounds.
I: The warning catches me before the request does. Then I notice the rescuer's hands shaking from supporting the man's weight.
choice first_attention
option story "Ask the Samaritan what happened while I bring water." -> hear_story
option care "Ask Ezra what care is needed and begin clearing a place." -> hear_care
label hear_story
Samaritan: Robbers left him beside the road. I put him on my animal. Now help me get him inside.
I: He gives me the water cup to carry. Ezra starts clearing the doorway without me.
goto admit
label hear_care
Ezra: Clear the doorway. Bring a blanket. We can ask about the road once he is settled.
I: We make room together. The Samaritan tells Ezra what happened while I fetch the blanket.
goto admit
label admit
move Ezra exit
show Traveller sad left
camera action Samaritan Traveller cut
act Samaritan steady Traveller "The Samaritan steadies the injured traveller while I clear the doorway."
Traveller [sad]: Water. Please.
I: We help him inside. The Samaritan stays beside him.
scene inn
show Ezra worried left
show Mara skeptical right
camera two Ezra Mara cut
Ezra: That sheltered space was where you were going to sleep. We can move your bedding, or ask the others to shift their places.
choice make_space
option own "Move my bedding into the courtyard; keep the other guests settled." -> own_space
option shared "Ask the guests to make room together; organise the rearrangement." -> shared_space ; SharedSpace = true
label own_space
Ezra: I'll find another blanket. It gets cold out here.
I: I move my bedding. The other guests keep their places; Ezra still has rooms to prepare.
goto mistrust
label shared_space
Mara: I will move my things. But help me keep my goods dry.
I: We shift bedding and bundles together. It takes longer, and Mara makes me check the awning twice.
goto mistrust
label mistrust
Mara [worried]: My brother was cheated on that road. Why should we trust this Samaritan?
Ezra [skeptical]: Was the man who cheated him this man?
Mara: No. But I cannot afford another mistake.
choice answer_mara
option open "Say openly: we can protect your goods without blaming a whole people." -> open_reply ; PublicReply = true
option private "Speak privately: ask what safeguard would let her help without trusting blindly." -> private_reply
label open_reply
camera listener Mara over 0.65
I: I say that everyone can hear a warning about a real risk. An accusation against a whole people is different.
Mara [embarrassed]: You could have said that without making everyone look at me.
I: She folds her blanket slowly. My objection is public; so is her discomfort.
goto dawn
label private_reply
camera listener Mara over 0.65
Mara [worried]: Keep my bundle in the locked room. Then I can bring clean water.
I: We arrange it. She helps, but the other guests have not heard anyone challenge the suspicion.
goto dawn
label dawn
scene inn
show Samaritan neutral left
show Ezra neutral right
rest Ezra attentive
camera two Samaritan Ezra cut
I: After staying through the night, at dawn the Samaritan gives Ezra two denarii, silver coins, and promises to repay further expenses when he returns.
act Samaritan give Ezra "Two coins pass to the innkeeper; the promise covers care beyond this morning."
Ezra [worried]: The payment helps. Someone still has to change the water and check on him.
I: I also promised to help carry the inn's evening supplies. Another worker can exchange duties with me, or Mara can take the first care shift if I explain what is needed.
choice responsibility
option stay "Exchange duties with the worker and take the care shift myself." -> stay_care ; Stayed = true
option handover "Brief Mara, check that she agrees, and keep my delivery commitment." -> share_care
label stay_care
move Samaritan exit
Ezra [relieved]: I will tell the worker where the supplies go. You stay here.
I: My plan now depends on that worker carrying what I promised to carry. I thank them before they leave.
goto departure
label share_care
move Samaritan exit
show Mara curious left
camera two Mara Ezra cut
Mara: Tell me when to call Ezra. I am helping with water, not promising to heal him.
I: We agree on the handover. I finish the delivery; Mara takes the first shift.
goto departure
label departure
I: By evening the traveller is resting under shelter. Before the taxi returns, I leave Ezra a clear account of the work still needed.
scene study
show Aquinas curious center
camera medium
I: The next stop is Italy, in the thirteenth century. Thomas Aquinas closes a book as I arrive. I tell him about the inn.
Aquinas: Begin with the words Jesus and the legal expert discuss: love God, and love your neighbour. They are drawing on Deuteronomy and Leviticus.
Aquinas: Leviticus also commands love for the resident outsider. Mercy was not invented at that roadside inn.
I: In Luke's parable, a priest and a Levite pass the wounded man. The story gives no reasons. The Samaritan helps.
Aquinas: Jesus turns the question. Not simply who belongs inside my boundary, but who acted as a neighbour to the wounded man.
if PublicReply == true -> public_callback else private_callback
label public_callback
Aquinas: You challenged the accusation openly. How will you keep Mara's embarrassment from closing the conversation?
goto charity
label private_callback
Aquinas: You found a safeguard and Mara helped. Who will challenge the wider suspicion if everyone leaves it unspoken?
goto charity
label charity
Aquinas: Charity means loving God and other people in relation to God. It includes enemies. It does not require liking every person or trusting every promise.
I: He distinguishes charity, a theological virtue received through grace, from natural law: moral principles human reason can recognise.
if SharedSpace == true -> shared_callback else own_callback
label shared_callback
Aquinas: You shared the inconvenience. Did you hear the people who bore it?
goto care_callback
label own_callback
Aquinas: You gave up your sleeping place. That was one response, not a command that you must always bear every cost alone.
goto care_callback
label care_callback
if Stayed == true -> stayed_callback else handed_callback
label stayed_callback
I: I stayed with the traveller, but another worker carried my delivery. I cannot describe that as doing everything myself.
goto changed_case
label handed_callback
I: Mara took a care shift. Arranging help did not make the injured man somebody else's problem forever.
goto changed_case
label changed_case
Aquinas [curious]: Now change one detail. Your close companion also needs help. The stranger's danger is greater. What do you do?
choice changed_need
option urgent "Attend to the stranger's urgent danger first and explain the delay to my companion." -> urgent_answer
option promise "Keep my commitment to my companion while urgently securing capable help for the stranger." -> promise_answer
option together "Ask my companion to help me arrange care for both, if they are able." -> together_answer
label urgent_answer
Aquinas: Urgency can outweigh closeness. What will you arrange so your companion is not forgotten?
goto return
label promise_answer
Aquinas: A commitment matters. But if no capable helper comes, repeating your promise does not remove the stranger's danger.
goto return
label together_answer
Aquinas: Shared care may work. First establish whether your companion can help; needing help is not the same as having strength to give it.
goto return
label return
I: Jesus was Jewish. His followers' belief in him as Messiah and risen Lord, and the movement's spread among Gentiles, helped Christianity emerge. Judaism continued developing too.
I: Aquinas lives many centuries later, bringing Christian scripture into conversation with Aristotle. His account is one influential Christian ethical system, not the only one.
scene classroom
I: Back at school, a group chat is arguing about whether to include someone nobody trusts. I open a message: What are we actually worried they might do? What would let us help safely?
I: Before sending it, I add: I can take one part of the work. Let's decide who takes the rest.
end
