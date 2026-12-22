# Step pictures for the four cards in src/lib/cyber-cards.ts.
# Same look as batch11-gaps.py. Writes the full prompts to batch13-cyber.json.
import importlib.util,json,os
D=os.path.dirname(os.path.abspath(__file__))
sp=importlib.util.spec_from_file_location('b11',os.path.join(D,'batch11-gaps.py'));b=importlib.util.module_from_spec(sp);sp.loader.exec_module(b)
H=b.H
S={
'cyberattack-0':(1,"In a kitchen, the person flips a wall light switch with one hand while looking up at a hanging lamp that is off and dark. The other hand holds a phone with a plain blank dark screen."),
'cyberattack-1':(1,"At a kitchen sink the person fills a large clear water jug from the running tap. Two full clear bottles and one full cooking pot stand on the counter."),
'cyberattack-2':(1,"The person sits at a table and leans toward a small portable battery radio with a long antenna, one hand turning its dial, listening. Small soft sound waves come from the speaker. A small orange flashlight stands upright on the table, shining at the ceiling. No candle, no flame, no oil lamp."),
'cyberattack-3':(0,"Close-up: one hand holds a smartphone upright. The screen shows only one large simple white airplane symbol on dark navy, and a small green battery bar."+H),
'cyberattack-4':(1,"The person kneels in front of an open pantry shelf with cans, jars, and water bottles, and ticks lines on a clipboard with a pencil. A few banknotes and one small orange pill bottle lie on a low table next to them."),
'cyberattack-5':(0,"One smartphone floating upright in the center, large. Its screen shows one big blank white message bubble. A large orange fishing hook on a line hangs down from the top, right in front of the message bubble, like bait. Next to the phone, one orange warning triangle with an exclamation mark. No people, no hands."),
'cyberattack-6':(0,"Outdoors on a sidewalk in front of one small simple house, exactly two people stand face to face: one adult with short dark brown hair and a sage green shirt hands one full water bottle to one older neighbor with gray hair and a blue cardigan. Both smile and wear shoes. Each has exactly two arms. No doors open."),
'cyber-ready-0':(1,"The person puts a large clear full water jug on a storage shelf. The shelf already holds several more full water jugs, food cans and jars in neat rows."),
'cyber-ready-1':(0,"Close-up: one open small navy blue metal cash box on a table with a neat stack of plain green banknotes inside. Exactly one hand, coming from the right, lays one more banknote on the stack. Only one hand in the whole picture."),
'cyber-ready-2':(0,"Close-up: one hand writes with a pen in a small paper notebook. The page shows only a column of tiny simple round person icons, each with a gray scribble line beside it. A switched-off phone lies beside the notebook."+H),
'cyber-ready-3':(0,"Close-up on a table, no people and no hands: one clear zip bag lying flat, half open, with a few sheets of paper sliding out of it. One sheet shows a simple blank ID card with a small gray portrait shape and gray lines, the others show only gray lines. A small blank navy passport booklet lies next to it."),
'cyber-ready-4':(0,"On a wooden table, neatly side by side: one small hand-crank radio with an antenna, one orange flashlight, one pack of batteries, and one navy blue power bank with four small green lights. No people."),
'cyber-ready-5':(0,"Exactly three people stand together under a large green tree beside a park bench: one adult in a sage green shirt, one adult in a blue t-shirt and one child in an orange shirt. The adult in green points at the tree with one hand, showing it is the meeting place. All calm, all wearing shoes."),
'cyber-ready-6':(0,"Close-up: one hand holds a smartphone. The screen shows only one large simple closed padlock symbol, and below it a smaller green check mark. A small floating navy shield shape beside the phone."+H),
'cyber-ready-7':(0,"On a desk, one closed navy laptop on the left. On the right, clearly apart from it, one small orange portable hard drive with its own short cable neatly coiled on top, the plug free and not connected to anything. A wide empty gap between the laptop and the drive. Exactly one cable in the picture, and it does not touch the laptop. A small green check mark above the drive. No people, no hands."),
'no-phones-0':(0,"Exactly two people stand face to face outside, each holding up their own smartphone and comparing them. One adult with short dark brown hair and a sage green shirt, one adult with dark hair and a blue t-shirt. Both look puzzled but calm. The phone screens are plain dark. Both wear shoes. Each person has exactly two arms."),
'no-phones-1':(0,"Close-up: exactly one hand holds one smartphone upright from the side. The screen shows one short blank sage green speech bubble with a small orange arrow pointing up beside it, being sent. Exactly one hand with one thumb and four fingers."),
'no-phones-2':(1,"Standing outside, the person holds a smartphone to one ear, calling, looking serious but calm. Behind them, far away, one simple cell tower on a hill sends soft curved orange waves toward them."),
'no-phones-3':(1,"Standing in a wide open field under an open sky, the person holds a smartphone out in front with one hand and looks at it. High in the sky is one small simple satellite with two solar panels. A soft dotted orange line goes from the phone up to the satellite."),
'no-phones-4':(0,"At a park bench under one big tree, exactly two people meet: one adult in a sage green shirt walks in from the left with one arm raised to wave, and one adult in a blue t-shirt already stands by the bench and waves back. Both happy, both wearing shoes."),
'no-phones-5':(1,"Seen from the side and slightly behind, the person sticks a small paper note onto a closed orange front door with one hand. The note shows only a few gray scribble lines. A small backpack is on their back."),
'no-phones-6':(0,"Inside a parked navy blue car, exactly one adult with short dark brown hair and a sage green shirt sits in the driver's seat and turns the round radio knob on the dashboard with one hand, listening. Soft sound waves come from the dashboard speaker. The car stands still outdoors. Exactly two arms."),
'no-phones-7':(0,"A smartphone lies face up on a wooden table. Its screen shows only one simple white airplane symbol on dark navy. Beside it stands one round alarm clock with plain tick marks and no numbers, with a small curved orange arrow going once around it. No people."),
'no-cards-0':(1,"The person stands in front of a gray cash machine on a wall and holds a plain blank orange bank card, looking puzzled. The machine's screen is plain dark with one simple red cross shape."),
'no-cards-1':(0,"Close-up on a kitchen table: two hands count a few plain green banknotes, laid out in a neat row with some coins. Behind them stand three food cans, one bottle of water and one small orange pill bottle."+H),
'no-cards-2':(1,"In a small shop, the person holds a shopping basket with only one small orange pill bottle, one water bottle and two food cans in it, and walks past a shelf of candy and toys without taking anything."),
'no-cards-3':(0,"At a shop counter: one hand gives three small plain green banknotes to another open hand. An unplugged dark card reader lies on the counter. Exactly two hands, one from the left and one from the right, no faces."),
'no-cards-4':(0,"At a shop counter, exactly two people: a shopkeeper with an orange apron writes in an open paper notebook with a pencil, and a customer in a sage green shirt stands across the counter with a bag of groceries. Both friendly. The notebook shows only gray scribble lines."),
'no-cards-5':(0,"Close-up on a table: one hand writes with a pencil in a small notebook, next to a short stack of three paper receipts held by a paper clip. All papers show only gray scribble lines."+H),
'no-cards-6':(1,"The person sits at a table with a phone at one ear and holds a plain blank orange bank card up in the other hand, reading the back of it. On the table lies one sheet of paper with gray lines, with one line circled in orange."),
}
ICON=" One single small illustrated icon, centered, soft rounded 3D-like flat illustration with gentle shading, warm sunrise orange, sage green and deep navy palette, no face, no text, no letters, plain fully transparent background."
I={'i-cyber':"An open navy blue laptop computer with a big orange warning triangle on its dark screen."+ICON,
'i-cyberready':"A sage green shield with a closed orange padlock in front of it."+ICON,
'i-nosignal':"A navy blue cell phone tower with one bold red diagonal slash bar across it."+ICON,
'i-nocard':"One plain blank orange bank card with a navy stripe, with one bold red diagonal slash bar across it."+ICON}
out={}
for k,(kind,scene) in S.items():
    who={2:b.TWO,1:b.ONE,0:''}[kind]
    frame='whole bodies fully in frame with margin around them' if kind else 'the subject centered and fully in frame'
    out[k]=scene+' '+b.P.format(who=who,frame=frame)
out.update(I)
if __name__=='__main__':
    json.dump(out,open(os.path.join(D,'batch13-cyber.json'),'w'),indent=0);print(len(out))
