import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {afterEach,beforeEach,it,expect,vi} from 'vitest';
import {MemoryRouter} from 'react-router-dom';
import {GymSocialPreview} from '@/pages/GymSocialPreview';
const {storage}=vi.hoisted(()=>({storage:{get:vi.fn(),put:vi.fn()}}));
vi.mock('@/db/schema',()=>({db:{app_metadata:storage}}));
beforeEach(()=>{vi.clearAllMocks();storage.get.mockResolvedValue(undefined);storage.put.mockResolvedValue(undefined);});
afterEach(cleanup);
function open(id='shopping-cart'){return render(<MemoryRouter initialEntries={['/?workout='+id]}><GymSocialPreview userId="teacher" classId="ap"/></MemoryRouter>);}
function fill(label:string,value:string){fireEvent.change(screen.getByLabelText(label),{target:{value}});}
for(const [id,challenge,question] of [
 ['shopping-cart','A helpful habit can matter without being a reliable test of someone’s whole character.','What would you need to know before judging a person from one abandoned cart?'],
 ['generous-camera','A benefit and a concern about someone’s dignity can both deserve attention.','What would you need to know about the recipient’s choice before deciding whether sharing the video was fair?']
])it(`completes ${id}, preserving the original and accepting agreement`,async()=>{
 open(id);await screen.findByLabelText('Why might a reasonable person find this persuasive?');
 expect(screen.queryByText(/Simulated follow-up/)).toBeNull();
 expect(screen.getByText('Continue')).toBeDisabled();
 fill('Why might a reasonable person find this persuasive?','It values helping other people.');
 fireEvent.click(screen.getByLabelText('A quiet reader watching the exchange'));
 fill('What small change would you like your response to make?','Consider the limits.');
 fireEvent.click(screen.getByText('Continue'));
 fireEvent.click(screen.getByLabelText('This post is popular, so the argument must be sound.'));
 fill(question,'What information is missing?');
 expect(screen.getByText('Continue')).toBeDisabled();
 fireEvent.click(screen.getByLabelText(challenge));fireEvent.click(screen.getByText('Continue'));
 fill('Your position','Agree');fill('Your first reply','I agree that help matters.');
 fireEvent.click(screen.getByText('Send to the simulation'));
 expect(screen.getByText(/Simulated follow-up/)).toBeVisible();
 fill('Your revised reply','I agree that help matters, and context matters too.');
 fill('Which sentence changed, and why might that help your chosen audience?','I made room for an exception.');
 fireEvent.click(screen.getByText('Compare my replies'));
 expect(screen.getByText('I agree that help matters.')).toBeVisible();
 expect(screen.getByText('I agree that help matters, and context matters too.')).toBeVisible();
 expect(screen.getByText(/No student record or paid AI request/)).toBeVisible();
 await waitFor(()=>expect(storage.put).toHaveBeenLastCalledWith({key:`gym-social:v1:teacher:ap:${id}`,value:expect.stringContaining('"stage":4')}));
});
it('restores progress and isolates the other workout',async()=>{
 storage.get.mockImplementation(async(key:string)=>key.endsWith('shopping-cart')?{value:JSON.stringify({stage:2,reply:'Saved cart reply',stance:'Agree'})}:undefined);
 open();expect(await screen.findByLabelText('Your first reply')).toHaveValue('Saved cart reply');
 fireEvent.click(screen.getByRole('button',{name:/The Camera Was Also Feeling Generous/}));
 await screen.findByLabelText('Why might a reasonable person find this persuasive?');
 expect(storage.get).toHaveBeenCalledWith('gym-social:v1:teacher:ap:generous-camera');
 expect(screen.queryByDisplayValue('Saved cart reply')).toBeNull();
});
it('keeps editing possible when storage fails',async()=>{storage.get.mockRejectedValue(Error('unavailable'));open();await screen.findByText(/Local saving failed/);fill('Why might a reasonable person find this persuasive?','My reasoning');expect(screen.getByLabelText('Why might a reasonable person find this persuasive?')).toHaveValue('My reasoning');});
