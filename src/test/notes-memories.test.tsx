import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { earlierDays, useMemoryPreference } from '@/features/notes/memories';
import { OnThisDay } from '@/features/notes/OnThisDay';
import type { Block } from '@/features/notes/model';
import { shiftDay } from '@/features/notes/model';

const block = (date:string, text:string, order=1):Block => ({
  id:crypto.randomUUID(), text, order, date, style:'paragraph', createdAt:'2026-12-17T16:00:00.000Z',
});
afterEach(()=>{cleanup();localStorage.clear();});

it('uses assigned month/day and all earlier years, grouping repeated dates without mutating their order',()=>{
  const rows = [block('2022-12-18','Later',2),block('2022-12-18','First'),block('2025-12-18','Another year'),
    block('2026-12-18','Today'),block('2027-12-18','Future'),block('2024-12-17','Other'),
    block('2021-12-18','  '),{...block('2020-12-18','Removed'),deleted:true}];
  const days = earlierDays(rows,'2026-12-18','2026-12-18');
  expect(days.map(d=>d.day)).toEqual(['2025-12-18','2022-12-18']);
  expect(days[1].entries.map(b=>b.text)).toEqual(['First','Later']);
  expect(rows[0].text).toBe('Later');
  expect(earlierDays(rows,'2027-12-18','2026-12-18')).toEqual([]);
  expect(earlierDays(rows,'2025-12-18','2026-12-18').map(d=>d.day)).toEqual(['2022-12-18']);
});

it('separates leap day from nearby dates and handles a new year',()=>{
  const rows = ['2024-02-29','2027-02-28','2027-03-01','2026-12-31','2025-01-01'].map(date=>block(date,'Note'));
  expect(earlierDays(rows,'2028-02-29','2028-02-29').map(d=>d.day)).toEqual(['2024-02-29']);
  expect(earlierDays(rows,'2028-01-01','2028-02-29').map(d=>d.day)).toEqual(['2025-01-01']);
});

it('reveals previous writing on demand and keeps historical checklists read-only',()=>{
  const open=vi.fn(), onTag=vi.fn();
  const rows = [block('2022-01-02','- [ ] Read together #Books'),block('2022-01-02','Second paragraph',2),
    {...block('2021-01-02','Saved words'),title:'Morning pages',style:'writing' as const}];
  render(<OnThisDay blocks={rows} date="2023-01-02" actions={{openPage:vi.fn(),pages:[],onTag}} open={open}/>);
  const toggle=screen.getByRole('button',{name:/On this day/});
  expect(toggle).toHaveAttribute('aria-expanded','false');
  expect(screen.queryByText('Saved words')).toBeNull();
  fireEvent.click(toggle);
  expect(screen.getByRole('checkbox')).toBeDisabled();
  expect(screen.getByText('Morning pages')).toBeVisible();
  expect(screen.queryByText('Second paragraph')).toBeNull();
  fireEvent.click(screen.getByText('Read the rest here'));
  expect(screen.getByText('Second paragraph')).toBeVisible();
  fireEvent.click(screen.getByRole('button',{name:'Open daily note 2022-01-02'}));
  expect(open).toHaveBeenCalledExactlyOnceWith('2022-01-02');
  fireEvent.click(screen.getByText('#Books'));
  expect(onTag).toHaveBeenCalledWith('books');
  fireEvent.click(toggle);
  expect(screen.queryByText('Saved words')).toBeNull();
});

it('hides empty anniversaries and scopes opt-out to this account on this device',()=>{
  function View({user}:{user:string}) {
    const [show,setShow] = useMemoryPreference(user);
    const [day,go] = useState('2025-01-05');
    return <>
      <button onClick={()=>setShow(!show)}>Preference</button>
      <button onClick={()=>go(shiftDay(day,1))}>Next</button>
      {show && <OnThisDay date={day} blocks={[block('2023-01-05','Past note')]}
        actions={{pages:[],onTag:vi.fn(),openPage:vi.fn()}} open={go}/>}
    </>;
  }
  const view=render(<View user="first"/>);
  fireEvent.click(screen.getByText('Preference'));
  expect(screen.queryByText('On this day')).toBeNull();
  view.unmount();
  const next=render(<View user="first"/>);
  expect(screen.queryByText('On this day')).toBeNull();
  next.rerender(<View user="second"/>);
  expect(within(next.container).getByText('On this day')).toBeVisible();
  fireEvent.click(screen.getByText('Next'));
  expect(screen.queryByText('On this day')).toBeNull();
});
