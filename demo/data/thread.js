// Thread Detective: game data.
//
// An ORIGINAL synthetic r/ChangeMyView-style thread written for this demo
// (not a LongSocialBench item). It has the same structure as a benchmark
// episode (a reply tree with explicit "reply to #N" links), just much smaller:
// 20 messages vs. a mean of 662 in the paper.
//
// Everything after the assignment below is plain JSON, so the Python
// reference (reference/thread_tools.py) can load the same file.
window.THREAD = {
  "title": "CMV: Group projects do more harm than good",
  "people": {
    "Maya": "#f7b7a3", "Leo": "#a9c8f5", "Priya": "#c9bcf6", "Sam": "#a8dcc5", "Jo": "#f6d38b",
    "Ava": "#f4b0c9", "Kai": "#b5e3e8", "Ben": "#dcc9ad", "Zoe": "#c9e4a6", "Tom": "#f2c1a0"
  },
  "comments": [
    {"id": 0,  "parent": null, "author": "Maya",  "t": 0,  "text": "CMV: Group projects do more harm than good. One person does all the work, and everyone gets the same grade."},
    {"id": 1,  "parent": 0,  "author": "Leo",   "t": 1,  "text": "Disagree. Working with people you didn't pick is literally what jobs are like."},
    {"id": 2,  "parent": 0,  "author": "Priya", "t": 2,  "text": "Don't ban them, fix them: let teams fire a member who does no work."},
    {"id": 3,  "parent": 0,  "author": "Kai",   "t": 3,  "text": "This take is fire 🔥"},
    {"id": 4,  "parent": 1,  "author": "Sam",   "t": 4,  "text": "At a job you get paid. Here I pay tuition to carry Greg."},
    {"id": 5,  "parent": 2,  "author": "Jo",    "t": 5,  "text": "YES. I would have fired two of mine last semester."},
    {"id": 6,  "parent": 4,  "author": "Leo",   "t": 6,  "text": "Fair, but if you split the work on day one, nobody ends up carrying anyone."},
    {"id": 7,  "parent": 2,  "author": "Ava",   "t": 7,  "text": "And who decides? Three friends could just vote out the quiet kid."},
    {"id": 8,  "parent": 6,  "author": "Sam",   "t": 8,  "text": "We split it on day one. Greg still vanished for two weeks."},
    {"id": 9,  "parent": 2,  "author": "Maya",  "t": 9,  "text": "Okay… I'd keep group projects if we could actually do that."},
    {"id": 10, "parent": 2,  "author": "Ben",   "t": 10, "text": "A reality show where your group votes you off? Sign me up."},
    {"id": 11, "parent": 8,  "author": "Leo",   "t": 11, "text": "Did you set deadlines? Even a shared doc with due dates helps."},
    {"id": 12, "parent": 0,  "author": "Zoe",   "t": 12, "text": "Fire alarm went off during my team's final presentation. Best idea the universe ever had."},
    {"id": 13, "parent": 11, "author": "Sam",   "t": 13, "text": "Deadlines were in our Discord chat. Nobody checks Discord. Worst app ever made."},
    {"id": 14, "parent": 7,  "author": "Maya",  "t": 14, "text": "Make it a majority vote and have the TA sign off. That fixes the quiet-kid problem."},
    {"id": 15, "parent": 13, "author": "Leo",   "t": 15, "text": "Discord is great if you turn on notifications. iMessage group chats are worse."},
    {"id": 16, "parent": 2,  "author": "Zoe",   "t": 16, "text": "Unrelated, but is the library open late during finals?"},
    {"id": 17, "parent": 15, "author": "Sam",   "t": 17, "text": "iMessage shows who read it. Discord pings you for every server ever."},
    {"id": 18, "parent": 2,  "author": "Tom",   "t": 18, "text": "Kicking someone out just teaches everyone to gang up on the weakest one."},
    {"id": 19, "parent": 1,  "author": "Maya",  "t": 19, "text": "Leo, jobs also fire people who don't do their work. That's kind of my point."}
  ],

  "untangle": {"chain": [1, 4, 6, 8, 11, 13, 15, 17]},

  "quiz": [
    {
      "capability": "Skill: spotting when a conversation changes topic (C4)",
      "question": "Leo and Sam start out arguing about group projects. By the end, they're arguing about Discord vs. iMessage. Which message is the first one about chat apps?",
      "hint": "Follow their back-and-forth from #1 using the ↩ tags, like in round 1.",
      "chain": [1, 4, 6, 8, 11, 13, 15, 17],
      "options": [
        {"text": "#11 (Leo)", "why": "Still about the group: it's about setting deadlines."},
        {"text": "#13 (Sam)", "gold": true, "why": "Sam starts trashing Discord, and they never go back to group projects."},
        {"text": "#15 (Leo)", "why": "It's about apps, but the switch already happened one message earlier."},
        {"text": "#17 (Sam)", "why": "Too late. They've been arguing about apps for a while."}
      ],
      "evidence": [1, 4, 6, 8, 11, 13, 15, 17]
    },
    {
      "capability": "Skill: tracking one person across the thread (C5)",
      "question": "Maya started the thread by saying group projects do more harm than good. By the end, did she change her mind?",
      "hint": "Maya wrote 4 messages in different parts of the list. Look for her M avatar.",
      "options": [
        {"text": "No, never", "why": "#19 sounds firm, but read #9."},
        {"text": "Partly, with a fix", "gold": true, "why": "#9 and #14: she'd keep them if slackers could be fired. Her messages are spread across different parts of the thread."},
        {"text": "Yes, fully", "why": "Too far. She only accepts them with a fix."},
        {"text": "No, even more against", "why": "The opposite. She softens in #9."}
      ],
      "evidence": [0, 9, 14, 19]
    }
  ],

  "search": {
    "question": "How do people react to Priya's idea of letting teams fire a slacker?",
    "budget": 3,
    "about": 2,
    "useful": [5, 7, 9, 10, 18]
  },

  "judge": {
    "about": 2,
    "order": [5, 10, 7, 16, 9, 18],
    "labels": {"5": "for", "7": "against", "9": "for", "10": "for", "16": "off", "18": "against"},
    "notes": {
      "5":  "Easy one: a clear yes.",
      "7":  "A question, but it means \"this won't work\". That's against.",
      "9":  "Maya likes it. A yes.",
      "10": "It's a joke, but \"Sign me up\" means yes.",
      "16": "Nothing to do with the idea.",
      "18": "Says it would make people mean. Against."
    }
  }
};
