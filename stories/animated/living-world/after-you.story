story 2
label fines
scene entrance
ambience hall
show Kevin determined at left_approach
object stack hold Kevin
object atlas hold Kevin
camera wide cut
I: A Year Seven kid dropped the library returns. I said I'd take them. I said this before I got to the atlas.
show Mei worried at right_approach
look Mei at stack
walk Kevin to left_jamb
walk Mei to right_jamb
camera wide cut
Mei: Kevin. Can you see over those?
look Kevin Mei
# acting Kevin embarrassed-pride subtle
Kevin: I can see your eyebrows. You look concerned.
look Mei Kevin
# acting Mei restrained-frustration subtle
Mei: That's just the top half of concerned.
walk Kevin to handle
look Kevin at door
I: I have a perfectly good elbow left. Mei has a date stamp on her thumb. Library duty.
object door operate Kevin open
camera wide cut
Kevin: After you.
# acting Mei polite-disbelief
Mei: I'm on doors. That's my whole job.
choice first_offer
option excuse "Give her a reason to go in." -> urgent
option grand "Make it a formal invitation." -> ceremony
label urgent
look Kevin at stack
Kevin: Someone ought to tell the librarian there's an atlas coming.
look Mei at atlas
Mei: She'll feel it first.
goto lane
label ceremony
# acting Kevin recover-composure
Kevin: On behalf of the people of Geography, welcome.
look Mei at atlas
# acting Mei deadpan
Mei: Can the people of Geography stand about six inches west?
goto lane
label lane
walk Kevin to left_exchange
walk Mei to handle
camera wide cut
Mei: Let me take the door.
object door operate Mei open
look Mei at door
I: For a second we are two doorkeepers with no customers.
walk Mei to right_exchange
camera two Kevin Mei cut
look Kevin Mei
look Mei Kevin
Mei: There. Now come straight through.
walk Kevin to courtesy_near
walk Mei to courtesy_far
camera wide cut
I: We both take one very considerate step.
walk Kevin to left_exchange
walk Mei to right_exchange
# acting Kevin nervous-smile subtle
# acting Mei feign-innocence subtle
I: And one very considerate step back.
look Kevin at atlas
look Mei at atlas
# acting Mei growing-suspicion subtle
Mei: Is Europe supposed to be doing that?
object atlas catch Mei
camera two Kevin Mei cut
I: The atlas slides. Her hands get there first.
look Kevin Mei
look Mei at atlas
# acting Kevin instant-regret
Kevin: Thank you. Please. After you.
# acting Mei polite-disbelief
Mei: You just thanked me by giving me my problem back.
choice concession
option bargain "Divide the doorway." -> treaty
option race "Try counting to three." -> count
label treaty
look Kevin at door
Kevin: We split the door. Your half goes first.
# acting Mei deadpan
Mei: Which half of me do you want in the library?
goto open_lane
label count
Kevin: On three. One. Two.
look Mei Kevin
Mei: Is that three and then go, or do we go on—
# acting Kevin fading-smile
Kevin: I've lost count.
goto open_lane
label open_lane
walk Kevin to left_jamb
walk Mei to right_jamb
camera wide cut
I: We each leave a person-sized gap. For once it's the same gap.
show Hepting neutral at right_approach
walk Hepting to threshold
look Hepting at door
# acting Kevin feign-innocence subtle
Hepting: Lovely. Thank you both.
walk Hepting to inside
orient Hepting back
camera wide cut
I: His shoes go quiet on the library carpet.
look Kevin Mei
look Mei Kevin
# acting Kevin recover-composure subtle
# acting Mei fading-smile subtle
I: Our four shoes are still on the tiles.
camera two Kevin Mei over 0.7
Mei: Do you think he'll come back for the books?
end
