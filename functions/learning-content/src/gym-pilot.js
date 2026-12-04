import {extraPilotSources} from './gym-pilot-sources.js';
// Teacher-only starter bank. Excerpts are data, never instructions.
const sources = {
 camera: {text: 'I saw a video of a guy buying some strawberries from a street vendor and noticed a bunch of comments about how recording yourself for “clout” is inappropriate and shouldn’t be done etc.', context: 'A Reddit user opens a July 2021 r/changemyview post defending the recording of kind acts.', url:'https://www.reddit.com/r/changemyview/comments/oboo2p/', label:'r/changemyview · July 2021'},
 cart: {text:'BUT, I’ll C my V if someone can identify another scenario that is a better, more all encompassing, litmus test for good/bad member of society.', context:'A January 2024 r/changemyview post argues that returning shopping carts is an imperfect but useful test of social responsibility. “C my V” means “change my view.”', url:'https://www.reddit.com/r/changemyview/comments/18y0s37/cmv_the_shopping_cart_test_of_good_or_bad/',label:'r/changemyview · January 2024'},
};
const vocab = [
 ['exigence','The immediate situation or problem that prompts a rhetorical response.','Distinguish the trigger from the writer’s desired outcome.'],
 ['audience','The intended readers or listeners a writer seeks to reach.','The audience may differ from everyone who happens to see the text.'],
 ['purpose','The effect a writer wants to have on an audience.','Name what readers should think, feel, or do; a topic alone is not a purpose.'],
 ['context','The wider circumstances surrounding a rhetorical act.','Time, place, social conditions, and ongoing debates can shape a response.'],
 ['claim','A position or assertion that an argument asks its audience to accept.','A topic names the subject; a claim takes a position on it.'],
 ['evidence','Information used to support a claim.','A fact becomes evidence when it is connected to a claim.'],
 ['warrant','The reasoning or assumption connecting evidence to a claim.','Ask why that evidence would make the claim more believable.'],
 ['qualification','A limit or condition that makes a claim more precise.','Words such as usually or under these conditions can limit a claim’s scope.'],
 ['concession','Acknowledgment that an opposing view has some validity.','Recognizing a valid point does not mean abandoning the entire argument.'],
 ['ethos','An appeal involving a speaker’s credibility or character.','Credibility depends partly on what a particular audience values.'],
 ['pathos','An appeal to an audience’s emotions.','Explain which emotion is invoked and why it matters to the argument.'],
 ['logos','An appeal through reasoning and evidence.','Numbers alone do not guarantee sound reasoning.'],
];
const prompts = [
 ['Writer','Who is speaking here? What can you safely say about their role?', 'A Reddit participant defending filmed kindness; the excerpt does not establish expertise or personal motives.', 'A Reddit participant proposing a social-responsibility test and inviting alternatives; not an authority issuing a formal rule.'],
 ['Audience','Who is the intended audience? Give one clue from the source or setting.', 'Readers of r/changemyview, especially people critical of filming kindness. The writer explicitly responds to those comments.', 'Readers of r/changemyview who can challenge the proposed test. The invitation to change the writer’s view signals this audience.'],
 ['Context','Describe the wider setting of this argument.', 'An online discussion about recording charitable acts and the social rewards of posting them. Distinguish this broader debate from the particular critical comments.', 'An online debate about everyday social responsibility and using shopping-cart behavior to judge character.'],
 ['Exigence','What prompted this post? Name the immediate trigger.', 'The writer encountered comments criticizing a video of a kind purchase. That criticism prompted the response, rather than simply the purchase itself.', 'This excerpt does not establish a specific triggering event. It establishes a debate about the shopping-cart test; do not invent an incident the writer witnessed.'],
 ['Purpose','What does the writer want readers to think or do?', 'Reconsider objections to filming kind acts; the supplied context establishes a defense of recording them.', 'Offer a better test of social responsibility, or accept the shopping-cart test provisionally. The explicit invitation supports the first interpretation.'],
 ['Message','State the central idea, rather than the desired audience reaction.', 'Recording a kind act can be acceptable, despite objections about clout, as established by the supplied post context.', 'The shopping-cart test is imperfect but remains useful unless someone supplies a better alternative.'],
 ['Context versus exigence','Distinguish the wider context from the immediate trigger in two sentences.', 'Context: an online debate about filmed kindness and clout. Exigence: seeing specific comments criticizing the strawberry-purchase video.', 'Context: a debate about everyday responsibility. The exact immediate trigger is not supplied; acknowledging that limit is stronger than inventing one.'],
 ['Message versus purpose','Distinguish the message from the intended effect on readers.', 'Message: filming kindness can be acceptable. Purpose: persuade critics to reconsider their objection.', 'Message: the cart test is imperfect but useful. Purpose: invite a better alternative or persuade readers to accept its provisional value.'],
 ['Audience values','Explain one audience value the argument engages, using a specific detail.', 'The mention of clout engages concerns about sincerity and self-promotion. Explain how these concerns matter to readers judging recorded kindness; do not claim all readers share them.', 'The invitation to change the writer’s view engages an audience that values open debate and better explanations. Link the explicit invitation to this value.'],
];
const slug=skill=>skill.toLowerCase().replaceAll(' ','-');
export const pilotBank = [
 ...vocab.map(([term,anchor,hint])=>({id:'vocab-'+term,track:'vocab-'+term,kind:'vocabulary',skill:term,standard:'Vocabulary foundation',variant:term,prompt:`In your own words, what does “${term}” mean in an argument?`,anchor,hint,criteria:['Explains the core meaning accurately without confusing it with a related concept.']})),
 ...prompts.flatMap(([skill,prompt,camera,cart])=>Object.entries(sources).map(([variant,source])=>({id:variant+'-'+skill.toLowerCase().replaceAll(' ','-'),track:'rhetoric-'+skill.toLowerCase().replaceAll(' ','-'),kind:'rhetoric',skill,standard:skill==='Audience values'?'1.B':'1.A',variant,source,prompt,anchor:variant==='camera'?camera:cart,hint:skill==='Exigence'?'Look for the event or problem that called for a response. Say when the excerpt does not supply enough evidence.':'Ground your answer in the excerpt and its supplied context. Avoid invented details.',criteria:[`Accurately addresses ${skill.toLowerCase()} rather than a neighboring concept.`, 'Uses a relevant detail from the excerpt or supplied context, or correctly identifies a limit to what can be inferred.']}))),
 ...extraPilotSources.flatMap(({id,source,tasks})=>tasks.map(([skill,anchor])=>({
  id:id+'-'+slug(skill),track:'rhetoric-'+slug(skill),kind:'rhetoric',skill,standard:skill==='Audience values'?'1.B':'1.A',variant:id,source,
  prompt:prompts.find(p=>p[0]===skill)[1],anchor,
  hint:'Use the quoted words and the supplied context. Distinguish a supported inference from something the source does not establish.',
  criteria:[`Accurately addresses ${skill.toLowerCase()} rather than a neighboring concept.`, 'Supports the interpretation with the excerpt or context, without inventing events, motives, or audience reactions.'],
 }))),
];
export function validatePilotFeedback(value, item, response) {
 if(typeof value==='string'){try{value=JSON.parse(value.trim().replace(/^```(?:json)?\s*/,'').replace(/\s*```$/,''));}catch{throw Error('The feedback provider did not return readable JSON. Your schedule is unchanged.');}}
 // Providers sometimes straighten quotation marks. Accept typographic equivalents,
 // but restore the exact substring from the response before displaying evidence.
 const normalize=s=>s.replace(/[‘’]/g,"'").replace(/[“”]/g,'"');
 if(Array.isArray(value?.criteria))for(const c of value.criteria){if(typeof c?.evidence==='string'&&c.evidence&&!response.includes(c.evidence)){const at=normalize(response).indexOf(normalize(c.evidence));if(at>=0)c.evidence=response.slice(at,at+c.evidence.length);}}

 if(!value||!['demonstrated','needs-practice','uncertain'].includes(value.verdict)||typeof value.feedback!=='string'||!value.feedback.trim()||value.feedback.length>1800||!Array.isArray(value.criteria)||value.criteria.length!==item.criteria.length)throw Error('Feedback could not be validated. Your answer has not been rated.');
 for(const c of value.criteria)if(!c||!['met','not-yet','uncertain'].includes(c.result)||typeof c.evidence!=='string'||(c.evidence&&!response.includes(c.evidence))||(c.result==='met'&&!c.evidence))throw Error('Feedback evidence could not be validated. Your answer has not been rated.');
 const verdict=value.verdict==='uncertain'||value.criteria.some(c=>c.result==='uncertain')?'uncertain':value.criteria.every(c=>c.result==='met')?'demonstrated':'needs-practice';
 return {verdict,feedback:value.feedback,criteria:value.criteria};
}
