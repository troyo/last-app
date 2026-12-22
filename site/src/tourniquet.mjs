// "How to make a tourniquet in an emergency" (/guides/how-to-make-a-tourniquet/). A website page, not one of the app's guides,
// so it never counts toward a number of guides. Added from the December 2026 Semrush research.
//
// Medical page. Every step comes from a source in `src` below; add nothing that is not in one of them. Pressure always comes
// first, and the page says plainly that a homemade tourniquet often fails. The sources disagree on two things, so the page
// leaves them out: whether to tie it over clothing or on bare skin, and "as high as possible" (we use the Red Cross 2 to 3 inches).
// `pic` names a picture in assets/show/ai. `{id}` is swapped for that guide's address.
export const TOURNIQUET = {
  slug: 'how-to-make-a-tourniquet',
  name: 'How to make a tourniquet',
  sub: 'When pressure can’t stop an arm or leg from pouring blood.',
  icon: 'bandage',
  h1: 'How to make a tourniquet in an emergency',
  title: 'How to Make a Tourniquet in an Emergency',
  desc: 'How to make a tourniquet from cloth and a stick when an arm or leg won’t stop bleeding: when to use one, where to tie it, and what never to use.',
  when: 'An arm or leg is pouring blood, hard pressure is not stopping it, and you have no real tourniquet.',
  intro: 'A tourniquet is a tight band that shuts off the blood to an arm or leg. It is for bleeding that could kill someone in minutes, and only when pressing hard is not enough. A factory-made one works far better. A homemade one often fails, even when it is made well, so keep pressing on the wound the whole time you are making it.',
  answer: 'Press hard on the wound first. If an arm or leg is still pouring blood, tie a strong strip of cloth 2 to 3 inches above the wound, not on a joint. Knot a stick into it and twist until the bleeding stops. Tie the stick in place, write down the time, and don’t loosen it.',
  nums: [['2 to 3 inches', 'above the wound, toward the body'], ['2 inches', 'wide or so: a strip, never a cord'], ['1 stick', 'without one, it almost never works'], ['The time', 'write it down where it can be seen']],
  steps: [
    ['Press on the wound first', 'Push hard with a clean cloth or your bare hand, right on the wound. If someone else is there, one of you keeps pressing while the other makes the tourniquet.', 'press.webp', 'One person pressing a folded cloth hard onto another person’s bleeding arm'],
    ['Find a strong strip of cloth and a stick', 'Use soft, strong cloth about 2 inches wide, folded flat, and long enough to go around the arm or leg and tie. For the stick, use anything stiff that won’t snap.'],
    ['Wrap it 2 to 3 inches above the wound', '“Above” means between the wound and the body. Never put it on an elbow, a knee or the wound itself. If the wound is just below a joint, go above the joint.'],
    ['Tie the stick into the knot', 'Tie a half knot, like the first step of tying a shoe. Lay the stick on it, then tie a full knot over the stick.'],
    ['Twist until the bleeding stops', 'Turn the stick to tighten the cloth. Keep going until the blood stops, not just slows. It will hurt a lot. That is expected, and it does not mean you are doing it wrong.', 'tourniquet.webp', 'A cloth tied above the knee with a stick twisted through the knot. The wound is just below the knee, so the cloth goes above the joint'],
    ['Tie the stick down', 'Use the loose ends or another strip of cloth, so the stick can’t spin back.'],
    ['Write down the time', 'Put it on their skin, on tape or on paper that stays with them. Whoever treats them next needs to know.'],
    ['Still bleeding? Add a second one', 'Keep pressing on the wound and put a second tourniquet above the first, closer to the body.'],
    ['Leave it on and get to medical help', 'Do whatever it takes to reach a doctor, a hospital or anyone with medical training. Don’t loosen it to check. Keep them lying down and warm.'],
  ],
  dont: [
    'Don’t use wire, cord, shoelaces or a cable. They are too narrow to work.',
    'Don’t count on a belt. Most are too stiff to twist tight enough.',
    'Don’t use one anywhere but an arm or a leg. Anywhere else, press hard and keep pressing.',
    'Don’t loosen it or take it off yourself once the bleeding has stopped.',
    'Don’t use one for a snake bite. It can do more harm.',
    'Don’t use a homemade one on a baby or very small child. Press hard instead.',
  ],
  faq: [
    ['When should you use a tourniquet?', 'Only for an arm or leg that is bleeding so badly it could kill, when hard pressure is not stopping it or you can’t keep pressing. For most cuts, even bad ones, steady pressure works.'],
    ['Do homemade tourniquets work?', 'Sometimes. In one study on a training dummy, homemade ones with no stick to twist failed 99% of the time. With a stick they still failed about 1 time in 3. That is why you press first, keep pressing, and keep a real one in your first aid kit.'],
    ['Can you use a belt as a tourniquet?', 'It is a poor choice. Most belts are too stiff to twist tight enough to stop the blood. A strong strip of cloth and a stick is better, and a real tourniquet is better still.'],
    ['How long can a tourniquet stay on?', 'Doctors generally count about 2 hours as the time before lasting damage becomes more likely. Get to medical care as fast as you can, but don’t take it off yourself, even after 2 hours. That is a job for someone with medical training.'],
    ['Where do you put a tourniquet?', 'On an arm or leg, 2 to 3 inches above the wound, between the wound and the body. Never on a joint and never on the wound itself.'],
    ['Should a tourniquet hurt?', 'Yes. One that is tight enough hurts a lot. Pain is not a reason to loosen it.'],
    ['What tourniquet should I buy for a first aid kit?', 'A purpose-made one, not a cheap copy. Ohio State’s medical center names the C-A-T, SOF and SWAT-T, and warns that some discount ones have failed. Practice putting it on before you need it, and take a Stop the Bleed class if there is one near you.'],
  ],
  src: [
    { by: 'American Red Cross', title: 'How to apply a tourniquet', url: 'https://www.redcross.org/take-a-class/resources/articles/how-to-apply-a-tourniquet' },
    { by: 'US Department of State', title: 'MARCH: massive bleeding', url: 'https://fsiapps.state.gov/DLD/MARCH/en/html/module2_p3.htm' },
    { by: 'Cleveland Clinic', title: 'Tourniquet', url: 'https://my.clevelandclinic.org/health/treatments/tourniquet' },
    { by: 'Ohio State University Wexner Medical Center', title: 'When and how to use a tourniquet', url: 'https://health.osu.edu/health/general-health/tourniquet' },
    { by: 'US National Library of Medicine (PubMed)', title: 'Study of improvised tourniquets', url: 'https://pubmed.ncbi.nlm.nih.gov/26125163/' },
    { by: 'American College of Surgeons', title: 'Stop the Bleed', url: 'https://www.stopthebleed.org/' },
  ],
  related: ['bleeding', 'wound', 'cpr', 'broken-bone', 'snake-bite', 'topic:first-aid'],
};
