import { designNotes, type DesignNote } from './experience'

export const storyNotes: DesignNote[] = [
  {
    ...designNotes[0],
    paragraphs: [
      'I like to understand what people are trying to do and why before I get too far into the UI. I share rough drafts early and often. My favorite part of critique is when someone’s feedback makes me rethink an assumption I didn’t even realize I was making.',
    ],
  },
  ...designNotes.slice(1, 5),
  {
    title: 'Bring the team along',
    paragraphs: [
      'I try to keep the team steady when deadlines get tight and give feedback that’s both honest and actionable. When we started using AI in our design work, I volunteered to walk teammates through what I’d tried, including what didn’t work.',
    ],
  },
]

export const storySummaries = {
  code: 'When two agents are writing code and a third needs an answer, which thread do I open? I forked T3 Code to bring those decisions into one place and built a design mode so I could make precise edits myself.',
  conflux: 'I wanted to know which pieces of armor in my vault would get me the stats I wanted. I built an optimizer that answers that question and shows me what I’m missing if I can’t get there yet.',
  reverie: 'My recorder would sometimes stop when I switched windows. I built one that kept recording and used sound to tell me, mid-game, whether it got the clip.',
  apply: 'Experts who finished a project had to leave Meridial to find their next one. I designed a way to search, compare requirements, and apply with the account they already had.',
  synapse: 'I led design for the launch of Synapse. I worked with experts and operations managers to design a set of reusable tools for tasks ranging from comparing AI responses to reviewing code.',
  more: 'I drew the typeface you’re reading. I also made a workout tracker, a tool for making wallpapers, and a collection of loading animations for those few seconds when you’re waiting on an AI.',
}
