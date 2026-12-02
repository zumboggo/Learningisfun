import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {EnglishCornerTracking} from '../components/EnglishCornerTracking';
import {animatedCall} from '../services/animated-stories';
vi.mock('../services/animated-stories',()=>({animatedCall:vi.fn()}));
const fixture={roster:[{userId:'one',name:'Alice'},{userId:'two',name:'Ben'}],sessions:[],delivery:{ready:false,status:'Email setup needed'}};
beforeEach(()=>{vi.mocked(animatedCall).mockReset();vi.mocked(animatedCall).mockResolvedValue(fixture);HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};});
afterEach(cleanup);
it('selects a subset with individual two/five requirements and confirms the saved deadline',async()=>{
 render(<EnglishCornerTracking assignmentId="episode" title="Our story"/>);fireEvent.click(screen.getByRole('button',{name:/Track English Corner/}));
 await screen.findByRole('checkbox',{name:'Alice'});expect(screen.getByText(/Email setup needed/)).toBeVisible();
 fireEvent.change(screen.getByLabelText('Wednesday deadline'),{target:{value:'2099-12-02'}});
 fireEvent.click(screen.getByLabelText('Alice'));fireEvent.click(screen.getByLabelText('Ben'));fireEvent.change(screen.getByLabelText('Sentence requirement for Alice'),{target:{value:'2'}});
 fireEvent.click(screen.getByRole('button',{name:'Track selected students'}));
 await waitFor(()=>expect(animatedCall).toHaveBeenCalledWith('englishCornerSave',{assignmentId:'episode',dueDate:'2099-12-02',revision:0,students:[{userId:'one',minSentences:2},{userId:'two',minSentences:5}]}));
 expect(await screen.findByText(/Tracking 2 students/)).toBeVisible();
});
it('shows all saved statuses and allows an explicit excuse after the deadline',async()=>{
 const data={...fixture,sessions:[{dueDate:'2026-12-02',revision:3,students:[{userId:'one',name:'Alice',minSentences:2,status:'Completed on time',reason:'Done',needsAnother:false},{userId:'two',name:'Ben',minSentences:5,status:'Not completed by deadline',reason:'No answer',needsAnother:true}]}]};
 vi.mocked(animatedCall).mockResolvedValue(data);render(<EnglishCornerTracking assignmentId="episode" title="Our story"/>);fireEvent.click(screen.getByRole('button',{name:/Track English Corner/}));await screen.findByRole('checkbox',{name:'Alice'});
 fireEvent.change(screen.getByLabelText('Saved tracking'),{target:{value:'2026-12-02'}});
 expect(screen.getByText('Needs another English Corner: Ben')).toBeVisible();
 const summary=screen.getByText('Ben',{selector:'strong'}).closest('summary')!;fireEvent.click(summary);const row=summary.parentElement!;
 fireEvent.change(within(row).getByLabelText('Review note for Ben'),{target:{value:'Absent'}});fireEvent.click(within(row).getByRole('button',{name:'Excuse'}));
 await waitFor(()=>expect(animatedCall).toHaveBeenCalledWith('englishCornerReview',{assignmentId:'episode',dueDate:'2026-12-02',revision:3,studentId:'two',override:'excused',note:'Absent'}));
});
