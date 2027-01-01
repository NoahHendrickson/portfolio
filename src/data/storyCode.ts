export const codeStory = {
  intro: [
    'Sometimes I just want to try 24 pixels of padding instead of 16. I forked T3 Code so I could edit the interface directly while coding agents worked on other parts of the app.',
    'T3 Code gave me a way to run coding agents in one app. I redesigned how I track their work, answer questions, and switch between projects. I also built a visual editor into the preview.',
    'I use Noey Code to design and build my own projects. When I change the sidebar or try a new way to answer an agent’s question, I get to live with that decision on my next project.',
  ],
  facts: [
    { heading: 'My role', items: ['Product design', 'interaction design', 'design systems', 'implementation with coding agents'] },
    { heading: 'What I shipped', items: ['Desktop builds for macOS and Windows', 'a component library', 'three themes'] },
  ],
  projects: [
    'Which thread needs me right now? I used to open each conversation to find out. I designed a project view that brings questions from several agents into one conversation and lets me answer them there.',
    'Here, an agent working on D2 Conflux needs to know how six sliders should fit on a phone. I can pick an option without leaving the project or finding the original thread.',
    'Sometimes I want to follow every edit. Other times I just need to know what’s waiting on me. The Threads panel keeps the full list close by without making me manage each conversation myself.',
  ],
  systemTitle: 'Keeping three themes in sync',
  system: [
    'I could make one screen look good in three different styles pretty quickly. The hard part was keeping all three consistent as I changed the app.',
    'An agent can match a screenshot by drawing a new button, even when the right button already exists. The next time I change the original, the copy falls behind. I wanted to catch that mistake as soon as it happened.',
    'I connected the components in Figma to the ones in the app, then wrote checks for the mistakes I wanted to catch before a change shipped. Every Monday I review a report of anything that’s fallen out of sync.',
  ],
  parts: [
    { heading: 'Figma', body: 'I explore layouts here. If a component starts in code, an agent can bring it back into the kit so I can use it in my next design.' },
    { heading: 'Code Connect', body: 'Selecting a component in Figma points to the React component that renders it. That gives an agent the right import when it builds from a design.' },
    { heading: 'Storybook', body: 'I can switch themes on the same component and check its states with the styles the app actually uses.' },
    { heading: 'Design checks', body: 'A new component needs a story. A change to a story needs a Figma check. I also flag one-off colors, custom menus, and other places where an edit might bypass the library.' },
  ],
  sidebar: [
    'Grouping threads by project answered “Where was I working?” Grouping them by status answered “Who’s waiting on me?” I needed both, depending on how many projects I had open.',
    'Try switching between the layouts below. In the app I eventually combined two of them, so I can see what needs input inside each folder without losing the project context.',
  ],
  workflow: {
    'Focus mode': 'When I’m deep in one project, I want the space back. Focus mode turns the sidebar into tabs and lets me keep two threads side by side.',
    'Split agent': 'A second idea usually hits me before the first edit is done. I can open another agent on the same branch and give it the next change while the first keeps working.',
    'Scheduled tasks': 'T3 Code already supported scheduled tasks. I redesigned the setup so I could choose the project, instructions, timing, and model on one screen.',
  },
  composer: 'The message box is where I decide what to do next. I brought questions, usage limits, and work in progress close to the prompt so I can check them without losing my place.',
  design: [
    'Design mode is the part I wanted for myself. I can change the padding on a button in the preview, see how it looks, and send the edit to the agent with the exact value attached.',
    'I built a working version early so I could try it on real projects. I’m still refining the handoff between an edit I make in the preview and the change the agent makes in code.',
    'A spacing change that works on my monitor can push a heading onto another line on a laptop. Canvas mode lets me check the same edit at different screen sizes before I commit to it.',
  ],
}
