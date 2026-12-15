import {useEffect, useRef, type CSSProperties} from 'react';
import {gymMilestones} from '../../functions/learning-content/src/gym-milestones.js';

export type GymMilestone = (typeof gymMilestones)[number];
const apLangBonusGoal = gymMilestones[2];
const badgeGoals = [10, 30, 50, 75, 100, 150];

export function GymMilestoneProgress({completed, apLangBonus}: {completed?: number; apLangBonus: boolean}) {
  if (completed === undefined) return <p>Completion total is temporarily unavailable.</p>;
  const nextBadge = badgeGoals.find(goal => goal > completed);
  const remaining = Math.max(0, apLangBonusGoal - completed);

  return <section className="kg-milestone-progress" aria-label="Training milestones">
    <p className="kg-completed-total"><strong>{completed}</strong> distinct {completed === 1 ? 'prompt' : 'prompts'} completed</p>
    {nextBadge !== undefined && <div className="kg-next-badge">
      <label htmlFor="kg-badge-progress">Next badge at {nextBadge} prompts</label>
      <progress id="kg-badge-progress" value={completed} max={nextBadge}/>
    </div>}
    <ol className="kg-badges" role="list" aria-label="Prompt badges">
      {badgeGoals.map(goal => {
        const earned = completed >= goal;
        return <li key={goal} className={earned ? 'kg-badge-earned' : undefined}>
          <strong className="kg-badge-medal">{goal}</strong>
          <small>{earned ? 'Earned' : goal === nextBadge ? 'Next' : 'Locked'}</small>
        </li>;
      })}
    </ol>
    {apLangBonus && <p>{remaining
      ? `Complete ${remaining} more distinct ${remaining === 1 ? 'prompt' : 'prompts'} for the full AP Lang bonus of 3 percentage points.`
      : 'You’ve earned the full AP Lang bonus of 3 percentage points!'}</p>}
  </section>;
}

const burstColors = ['#fff0a0', '#ffbf66', '#ff8baf', '#b6f8df', '#9cd8ff'];
const burstPoints = [
  {left: '24%', top: '27%', delay: 0},
  {left: '77%', top: '22%', delay: 0.24},
  {left: '72%', top: '78%', delay: 0.48},
  {left: '29%', top: '73%', delay: 0.64},
];

export function GymMilestoneCelebration({milestone, apLangBonus, onContinue}: {
  milestone: GymMilestone;
  apLangBonus: boolean;
  onContinue: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  return <section className="kg-celebration" aria-labelledby="kg-celebration-title">
    <div className="kg-fireworks" aria-hidden="true">
      {burstPoints.map(({left, top, delay}, burst) => <div className="kg-firework" key={left} style={{left, top}}>
        {Array.from({length: 24}, (_, spark) => <span key={spark} style={{
          '--angle': `${spark * 29 + burst * 13}deg`,
          '--distance': spark % 2 ? 'var(--burst-radius)' : 'calc(var(--burst-radius) * .62)',
          '--spark': burstColors[(burst + spark) % burstColors.length],
          animationDelay: `${delay}s`,
        } as CSSProperties}/>)}
      </div>)}
    </div>
    <div className="kg-celebration-message">
      <h2 id="kg-celebration-title" ref={heading} tabIndex={-1}>Congratulations! You have completed {milestone} distinct prompts.</h2>
      {apLangBonus && milestone === apLangBonusGoal && <p>You’ve earned the full AP Lang bonus of 3 percentage points!</p>}
      <button onClick={onContinue}>Continue training</button>
    </div>
  </section>;
}
