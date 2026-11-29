// Demo episode for the LongSocialBench interactive lab.
//
// This is an ORIGINAL synthetic thread written for the class demo (not a
// benchmark item). It mimics the structure of a Reddit r/ChangeMyView episode
// at ~1/16 the size of a typical benchmark episode (40 comments vs. a mean of
// 662 nodes; ~2K tokens vs. a median of ~73K).
//
// Everything after "window.THREAD =" is plain JSON so the Python reference
// implementation (reference/thread_tools.py) can load the same file.
//
// Fields
//   comments[].id      integer; 0 is the root post; ids follow posting time
//   comments[].parent  id of the comment this one replies to (null for root)
//   comments[].author  structural reference (the benchmark replaces usernames)
//   comments[].t       minutes after the root post (serialization order)
//   questions[]        four-option items written in the LongSocialBench style:
//                      capability surface, scope, decision criterion, gold
//                      option, evidence nodes, and the error type each
//                      distractor is designed to catch.
window.THREAD = {
  "title": "CMV: Universities should ban laptops in lecture halls",
  "source": "Synthetic r/ChangeMyView-style episode written for this demo",
  "comments": [
    {"id": 0, "parent": null, "author": "OP", "t": 0,
     "text": "CMV: Universities should ban laptops in lecture halls. I TA a 300-person intro course, and from the back row I can see the screens: half the room is on shopping sites, group chats, or homework for other classes. Students who take notes by hand seem to remember more. A ban protects students from their own worst habits and from the screen glowing in front of them. Change my view."},
    {"id": 1, "parent": 0, "author": "P1", "t": 3,
     "text": "The obvious problem is accessibility. Students with disability accommodations need laptops, and a ban with exceptions outs them in front of 300 people."},
    {"id": 2, "parent": 0, "author": "P2", "t": 5,
     "text": "The research is the strongest part of your case. The well-known handwriting-versus-laptop experiments found that laptop note-takers did worse on conceptual questions because they transcribe lectures word for word instead of summarizing."},
    {"id": 3, "parent": 0, "author": "P8", "t": 8,
     "text": "Compromise: instead of a ban, make the front half of every lecture hall a laptop-free zone. People who want to focus sit there, everyone else does what they want in the back."},
    {"id": 4, "parent": 0, "author": "P10", "t": 10,
     "text": "Banning laptops doesn't fix attention. Students who are bored on a laptop will be bored on paper too. They'll doodle instead of shop."},
    {"id": 5, "parent": 1, "author": "OP", "t": 12,
     "text": "Fair, students with accommodations would be exempt. Disability services could issue a card."},
    {"id": 6, "parent": 2, "author": "P5", "t": 14,
     "text": "Those were small lab experiments. A much larger replication with several hundred students found no reliable difference in test scores between laptop and handwritten notes. When you scale the study up, the effect mostly disappears."},
    {"id": 7, "parent": 3, "author": "P9", "t": 15,
     "text": "Love this. I'd sit up front every single day."},
    {"id": 8, "parent": 4, "author": "OP", "t": 17,
     "text": "Doodling doesn't flash a video in the faces of the five people behind you. My point is the spillover onto other people's learning."},
    {"id": 9, "parent": 1, "author": "P4", "t": 18,
     "text": "Also students who aren't native English speakers and run translation tools during lecture."},
    {"id": 10, "parent": 2, "author": "P6", "t": 20,
     "text": "Anecdotally, I bombed my first stats midterm taking laptop notes and got a B+ after switching to paper. Handwriting works."},
    {"id": 11, "parent": 3, "author": "P13", "t": 21,
     "text": "Laptop-free zone up front, Netflix zone in the back. Most honest seating chart I've seen in this whole thread. Sign me up."},
    {"id": 12, "parent": 0, "author": "P11", "t": 23,
     "text": "Counterpoint: a lot of courses now run in-class quizzes through the learning management system. You literally need a device to participate."},
    {"id": 13, "parent": 8, "author": "P10", "t": 24,
     "text": "Then the fix for spillover is better lecturing. Engaged students don't open shopping tabs."},
    {"id": 14, "parent": 5, "author": "P1", "t": 26,
     "text": "A card doesn't fix it. If only three people in the room have laptops open, everyone knows why. The exemption is the disclosure."},
    {"id": 15, "parent": 3, "author": "P11", "t": 27,
     "text": "And who exactly is going to patrol the zone in a 300-seat room? The TA?"},
    {"id": 16, "parent": 2, "author": "P7", "t": 29,
     "text": "Who funded those experiments, though? Feels like a lot of weight to put on one paper."},
    {"id": 17, "parent": 13, "author": "OP", "t": 30,
     "text": "Even great lecturers lose a 300-person room around minute 40. Ultimately it's the professor's call how their room runs, but that's a side point. Engagement isn't a switch you can flip with a better slide deck."},
    {"id": 18, "parent": 3, "author": "P3", "t": 32,
     "text": "My department tried exactly this two years ago. The front half filled up within a week and the instructors said questions during lecture went way up."},
    {"id": 19, "parent": 12, "author": "P9", "t": 33,
     "text": "Phones work fine for quizzes. Also, our library already has a laptop-free zone on the quiet floor and nobody follows it, so I doubt it would work in a lecture hall either."},
    {"id": 20, "parent": 2, "author": "P3", "t": 35,
     "text": "There's also a second study showing that laptop multitasking lowers the scores of students sitting nearby, not just the person using the laptop."},
    {"id": 21, "parent": 3, "author": "P12", "t": 36,
     "text": "Zones just move the distraction three rows back. The screens are still in everyone's peripheral vision."},
    {"id": 22, "parent": 17, "author": "P10", "t": 38,
     "text": "If engagement isn't a switch, neither is attention on paper. You're trading visible distraction for invisible distraction, and learning doesn't actually improve."},
    {"id": 23, "parent": 14, "author": "OP", "t": 39,
     "text": "Okay, that's a real cost I hadn't thought through. Maybe a ban only makes sense in large intro lectures, and only where there's a designated laptop section, so sitting there isn't a signal about anything."},
    {"id": 24, "parent": 3, "author": "P6", "t": 41,
     "text": "Honestly the bigger problem is that lectures are recorded now, so half the class doesn't show up at all."},
    {"id": 25, "parent": 19, "author": "OP", "t": 42,
     "text": "Phones would be allowed during quiz windows. The ban is about the default of an open laptop for 75 minutes."},
    {"id": 26, "parent": 20, "author": "P2", "t": 44,
     "text": "Right, the second-hand distraction effect is the part people always miss."},
    {"id": 27, "parent": 22, "author": "OP", "t": 45,
     "text": "Maybe, but at least the invisible kind doesn't spread. A screen pulls the eyes of everyone sitting behind it."},
    {"id": 28, "parent": 3, "author": "P4", "t": 47,
     "text": "Zones assume students pick seats based on focus. They pick seats based on where their friends are sitting."},
    {"id": 29, "parent": 0, "author": "P12", "t": 48,
     "text": "Banning laptops in lecture halls treats adults like high schoolers. If they want to waste their own tuition, that's their call."},
    {"id": 30, "parent": 25, "author": "P11", "t": 50,
     "text": "So a phone is fine but a laptop isn't? That's going to be a fun rule to explain to a room full of people holding phones."},
    {"id": 31, "parent": 27, "author": "P10", "t": 51,
     "text": "Then this shouldn't be a university-wide rule at all. At my school the administration tried to set one tech policy for every classroom, and the faculty senate killed it because instructors control how their own courses are run."},
    {"id": 32, "parent": 3, "author": "P7", "t": 53,
     "text": "Off topic, but does anyone know if the 8am sections in the science building ever got better wifi?"},
    {"id": 33, "parent": 23, "author": "P1", "t": 54,
     "text": "A laptop section is something a lot of schools already do. That version I could live with."},
    {"id": 34, "parent": 29, "author": "OP", "t": 56,
     "text": "It's their tuition, but it isn't their lecture hall. The person sitting next to them paid tuition too."},
    {"id": 35, "parent": 31, "author": "OP", "t": 57,
     "text": "Is classroom policy really covered by academic freedom, though? I thought that was about research and what you teach, not device rules."},
    {"id": 36, "parent": 30, "author": "OP", "t": 59,
     "text": "Fair hit. The line between devices is blurrier than I made it sound."},
    {"id": 37, "parent": 29, "author": "P8", "t": 60,
     "text": "The laptop-free zone idea upthread handles this without treating anyone like a kid. I'd back that over a ban any day."},
    {"id": 38, "parent": 35, "author": "P10", "t": 62,
     "text": "Most faculty handbooks put it there. Instructors set course policies on attendance, devices, and grading; the administration can only issue guidelines."},
    {"id": 39, "parent": 38, "author": "OP", "t": 64,
     "text": "Then I'd retitle this: instructors, not universities, should be able to ban laptops in their own large lectures. That's a meaningful difference."},
    {"id": 40, "parent": 6, "author": "P2", "t": 66,
     "text": "Fair, the replication had a much bigger sample. I'd call the evidence mixed rather than strong."}
  ],
  "questions": [
    {
      "id": "q1",
      "capability": "C2",
      "capabilityName": "Reply-pair interaction",
      "stem": "A comment calls the handwriting-versus-laptop research the strongest part of OP's case. Which of its direct replies answers with the same kind of evidence but reaches the opposite conclusion?",
      "scopeLabel": "Direct replies to #2",
      "scope": [2, 6, 10, 16, 20],
      "criterion": "Compare each reply to its parent on two things: the kind of evidence, and the conclusion.",
      "evidence": [2, 6, 10, 16, 20],
      "options": [
        {"key": "A", "text": "The reply describing a personal grade jump after switching to paper", "node": 10,
         "why": "An anecdote, and it agrees with the parent."},
        {"key": "B", "text": "The reply pointing to a larger replication that found no reliable difference", "node": 6, "gold": true,
         "why": "A study, like the parent, but it disagrees."},
        {"key": "C", "text": "The reply questioning who funded the experiments", "node": 16,
         "why": "Disagrees, but offers no evidence."},
        {"key": "D", "text": "The reply citing a second study about effects on nearby students", "node": 20,
         "why": "A study, but it agrees with the parent."}
      ],
      "errorType": "Criterion use",
      "takeaway": "All four options are real replies. You have to check two things at once."
    },
    {
      "id": "q2",
      "capability": "C3",
      "capabilityName": "Collective structure",
      "stem": "A top-level comment proposes making the front half of lecture halls a laptop-free zone. How do its direct replies split among endorsing the idea, pushing back on it, and moving to a different topic?",
      "scopeLabel": "Direct replies to #3",
      "scope": [3, 7, 11, 15, 18, 21, 24, 28, 32],
      "criterion": "Only direct replies to #3. Jokes that sign up count as endorsing; rhetorical questions count as pushing back.",
      "evidence": [7, 11, 15, 18, 21, 24, 28, 32],
      "labels": {
        "7":  "endorse",
        "11": "endorse",
        "15": "pushback",
        "18": "endorse",
        "21": "pushback",
        "24": "other",
        "28": "pushback",
        "32": "other"
      },
      "labelNotes": {
        "7":  "Plain support.",
        "11": "A joke, but it ends 'Sign me up.'",
        "15": "'Who will patrol it?' means it can't work.",
        "18": "Their department tried it, and it worked.",
        "21": "Says the distraction just moves.",
        "24": "Changes the subject to attendance.",
        "28": "Says students won't sit that way.",
        "32": "Off topic (wifi)."
      },
      "options": [
        {"key": "A", "text": "Four endorse; three push back; two move elsewhere", "counts": [4, 3, 2],
         "why": "Wrong scope: also counts #37, from another branch."},
        {"key": "B", "text": "Three endorse; three push back; two move elsewhere", "counts": [3, 3, 2], "gold": true,
         "why": "Endorse #7 #11 #18 · push back #15 #21 #28 · other #24 #32."},
        {"key": "C", "text": "Two endorse; four push back; two move elsewhere", "counts": [2, 4, 2],
         "why": "Reads the Netflix joke (#11) as mockery. It ends 'Sign me up.'"},
        {"key": "D", "text": "Three endorse; two push back; three move elsewhere", "counts": [3, 2, 3],
         "why": "Reads 'who will patrol it?' (#15) as off topic. It's a no."}
      ],
      "errorType": "Thread structure / surface cue",
      "takeaway": "You have to judge all 8 replies with one rule, then count. This is one of the hardest skills for models."
    },
    {
      "id": "q3",
      "capability": "C4",
      "capabilityName": "Temporal dynamics",
      "stem": "Walk down this episode's longest reply chain, counting the chain's first comment as position one. At which position does the conversation permanently move away from whether a ban improves learning?",
      "scopeLabel": "The longest chain: #4 → #8 → #13 → #17 → #22 → #27 → #31 → #35 → #38 → #39",
      "scope": [4, 8, 13, 17, 22, 27, 31, 35, 38, 39],
      "criterion": "The first turn after which the chain never returns to learning. A brief aside doesn't count.",
      "evidence": [4, 8, 13, 17, 22, 27, 31, 35, 38, 39],
      "options": [
        {"key": "A", "text": "Position four",
         "why": "#17 mentions it in passing, then goes back to learning."},
        {"key": "B", "text": "Position seven", "gold": true,
         "why": "#31 switches to who sets the rules, and it never switches back."},
        {"key": "C", "text": "Position eight",
         "why": "#35 first says 'academic freedom', after the shift already happened."},
        {"key": "D", "text": "Position ten",
         "why": "#39 is OP's conclusion, not the turning point."}
      ],
      "errorType": "Thread structure / boundary",
      "takeaway": "In the transcript, these 10 turns are scattered among 26 other comments."
    },
    {
      "id": "q4",
      "capability": "C5",
      "capabilityName": "Participant profile",
      "stem": "Across all of OP's comments in this episode, which best describes how OP's position develops?",
      "scopeLabel": "Every comment authored by OP (5 separate branches)",
      "scope": [0, 5, 8, 17, 23, 25, 27, 34, 35, 36, 39],
      "criterion": "Follow one person across every branch. Narrowing keeps the claim but shrinks it; conceding drops it.",
      "evidence": [0, 5, 23, 25, 34, 36, 39],
      "options": [
        {"key": "A", "text": "Holds the original position unchanged throughout",
         "why": "Only true in one branch (#34)."},
        {"key": "B", "text": "Narrows the claim from a university-wide ban to instructor-set bans in large lectures with a laptop section", "gold": true,
         "why": "#23 shrinks it to large lectures; #39 hands it to instructors."},
        {"key": "C", "text": "Concedes the argument and withdraws the proposal",
         "why": "'Fair hit' (#36) concedes one small point, not the whole claim."},
        {"key": "D", "text": "Escalates to arguing that phones should be banned as well",
         "why": "The opposite: OP allows phones (#25)."}
      ],
      "errorType": "Aggregation across branches",
      "takeaway": "No single branch has the answer. You have to piece OP together from 5 branches."
    }
  ]
};
