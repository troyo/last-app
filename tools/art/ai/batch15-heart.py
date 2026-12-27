# Step pictures and the tile icon for the heart attack guide in src/lib/more-cards.ts.
# rb-heart-attack-0 was then edited once to add shoes. A pill-under-the-tongue picture for step 6 was dropped:
# it kept landing on top of the tongue.
# rb-heart-attack-2 is a copy of rb-stroke-4 and rb-heart-attack-7 a copy of rb-stroke-7: same scene.
import importlib.util, json, os
D = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('b', os.path.join(D, 'batch11-gaps.py'))
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)
S = {
'heart-attack-0': (2, "Side view: the blue-shirt person sits on the floor leaning back against a thick orange cushion that rests against a wall, so their back, shoulders and head are supported. Both knees are bent up, both feet flat on the floor. One hand rests on the center of their chest. The green-shirt helper kneels beside them with one hand on their shoulder, calm."),
'heart-attack-1': (2, "The blue-shirt person sits on the floor leaning back against a thick orange cushion, knees bent, breathing calmly. They wear an open-necked blue button-up shirt instead of a t-shirt. The helper kneels in front and gently opens the top button of the shirt collar with both hands."),
'heart-attack-3': (2, "The blue-shirt person sits on the floor leaning back against a thick orange cushion with knees bent. The helper kneels facing them, holding one small closed orange pill bottle with a blank label in one hand, and is asking a question. One empty speech bubble with one simple question mark floats next to the helper. The bottle stays closed."),
'heart-attack-4': (0, "Center: one small orange pill bottle with a blank label, with two round tablets lying next to it on a sage green plate. One big red 'not allowed' circle with a diagonal red slash over the bottle and the tablets together. No people, no hands."),
'heart-attack-5': (0, "Seen from above at a slight angle: two sage green saucers side by side with a clear gap between them. The left saucer holds exactly one large round white tablet. The right saucer holds exactly four small round orange tablets, neatly in a two by two square, clearly smaller than the white one. Behind the saucers stands one small glass of water. No people, no hands."),
'heart-attack-6': (2, "The blue-shirt person sits on the floor leaning back against a thick orange cushion with knees bent, holding out one open hand. The helper kneels facing them and reads the label on one very small brown glass pill bottle with a silver cap, held in one hand. The label is blank cream. The bottle is much smaller than a hand. The bottle stays closed."),
}
ICON = " One single small illustrated icon, centered, soft rounded 3D-like flat illustration with gentle shading, warm sunrise orange, sage green and deep navy palette, no face, no text, no letters, plain fully transparent background."
out = {}
for k, (kind, scene) in S.items():
    who = {2: b.TWO, 1: b.ONE, 0: ''}[kind]
    frame = 'whole bodies fully in frame with margin around them' if kind else 'the subject centered and fully in frame'
    out[k] = scene + ' ' + b.P.format(who=who, frame=frame)
out['i-heart'] = "One plump warm red-orange heart shape with one short zigzag navy heartbeat line across it." + ICON
if __name__ == '__main__':
    json.dump(out, open(os.path.join(D, 'batch15-heart.json'), 'w'), indent=0)
    print(len(out))
