# Step pictures for money-gone, lock-accounts and paper-backup in src/lib/cyber-cards.ts.
# Same look as batch11-gaps.py. Writes the full prompts to batch14-money.json.
import importlib.util,json,os
D=os.path.dirname(os.path.abspath(__file__))
sp=importlib.util.spec_from_file_location('b11',os.path.join(D,'batch11-gaps.py'));b=importlib.util.module_from_spec(sp);sp.loader.exec_module(b)
H=b.H
S={
'money-gone-0':(1,"Sitting at a kitchen table, the person holds a smartphone to one ear with one hand and holds up the back of a plain blank orange bank card with the other hand, reading it, serious but calm."),
'money-gone-1':(0,"Close-up on a table, no people and no hands: one plain blank orange bank card lying flat with one large closed navy padlock resting on top of it, and beside it a smartphone in a call, its screen showing only one simple green phone handset symbol."),
'money-gone-2':(0,"Close-up: one hand writes with a pencil in an open paper notebook. The page shows only neat gray scribble lines and one line circled in orange. A plain blank orange bank card lies next to the notebook."+H),
'money-gone-3':(1,"Seen from behind over the shoulder: the person sits at a desk in front of an open navy laptop, both hands on the keyboard. We see the back of their head and shoulders, and the laptop screen facing them and us. The screen shows only one large simple white closed padlock symbol with a curved orange arrow around it."),
'money-gone-4':(0,"Only three devices on an empty plain background, nothing else, no buildings, no vehicles, no plants, no tools, no people. In front in the center: one large smartphone with a green check mark on its light screen. Behind it on the left: one open laptop with a plain dark gray screen and one small red cross on the screen. Behind it on the right: one tablet with a plain dark gray screen and one small red cross on the screen."),
'money-gone-5':(1,"The person sits at a table with an open laptop and fills in a long blank form shown on its screen as plain gray lines and empty boxes. A paper notebook with gray scribble lines lies open next to the laptop."),
'money-gone-6':(0,"Close-up: one hand holds a smartphone. The screen shows a plain list of five gray lines, and one line is highlighted with a small orange circle around a tiny coin. A simple blank wall calendar with plain empty squares hangs behind."+H),
'lock-accounts-0':(0,"No people, no hands: one big closed cream paper envelope standing upright, seen from the front. In front of its lower right corner stands one ordinary closed orange padlock with a round gray metal shackle and a simple keyhole, a simple smooth rounded rectangle shape. Nothing else."),
'lock-accounts-1':(0,"Close-up: one hand holds a smartphone. The screen shows one simple white fingerprint symbol with a small green check mark under it. An open laptop with one plain white padlock symbol on its screen stands behind."+H),
'lock-accounts-2':(0,"No people, no hands: one large smartphone standing upright. In front of it one small plain orange SIM card with a gold chip is held safely behind one closed navy padlock."),
'lock-accounts-3':(0,"No people, no hands: one blank paper report with gray lines and one simple half-round gauge at the top, completely inside one large clear light-blue block of ice. One small closed orange padlock on the front of the ice block."),
'lock-accounts-4':(0,"Close-up: one hand holds a smartphone. The screen shows one large orange bell symbol and below it one short blank white message bubble with a small coin beside it."+H),
'lock-accounts-5':(0,"No people, no hands: one smartphone on the left showing a simple white bank building with columns on its screen. On the right one small friendly-shaped plain gray robot toy without any face, just a blank dark visor. The orange cable that connected them is unplugged in the middle, with a clear wide gap between its two ends."),
'lock-accounts-6':(0,"In a cozy living room, exactly three people sit close together on a sofa: one adult in a sage green shirt, one older adult with gray hair in a blue cardigan and one child in an orange shirt. The adult in green holds one finger to their lips, sharing a secret with a smile, and the others lean in to listen. All wear shoes."),
'lock-accounts-7':(0,"No people, no hands: one blank paper form with gray lines lying on a desk, a simple sage green shield with a small closed padlock standing on top of it, and a row of exactly six empty rounded white boxes in front of it."),
'paper-backup-0':(0,"Close-up: one hand writes with a pen on one large sheet of white paper that shows only gray scribble lines. Two plain blank bank cards, one orange and one navy, lie next to the sheet, back side up with a dark stripe."+H),
'paper-backup-1':(0,"Close-up from above on a plain table, no hands: one sheet of white paper lying flat with exactly four simple round navy person silhouettes in a column, plain filled head and shoulders with no faces at all, each with one gray scribble line and one tiny orange phone handset symbol beside it. A pen lies next to the paper. Flat vector style, not a photo."),
'paper-backup-2':(0,"On a table, no people: one sheet of white paper with gray scribble lines and one simple orange heart symbol at the top, one small orange pill bottle with a blank label, one blister pack of pills and a pen."),
'paper-backup-3':(0,"No people, no hands: one large sheet of white paper pinned to a cork board. On it a column of four simple symbols: a lightning bolt, a water drop, a phone handset and a small house under an umbrella, each with a gray scribble line beside it."),
'paper-backup-4':(0,"Close-up: one hand with a pencil circles one empty square on a plain blank calendar page with empty squares. Beside the calendar lie three envelopes with gray lines and a few plain green banknotes."+H),
'paper-backup-5':(0,"In a small workshop office, exactly two people stand and talk: one adult with short dark brown hair and a sage green shirt holds a small notebook and pencil, and one coworker in an orange apron points at a plain sheet of paper with gray lines on a clipboard. Both calm and friendly, both wearing shoes. Each has exactly two arms."),
'paper-backup-6':(0,"On a desk, no people: one small navy printer with one sheet of paper coming out of the top. The sheet shows only gray lines and one simple small bar chart. A neat stack of similar sheets lies next to it."),
'paper-backup-7':(0,"Seen from above: one large clear plastic zip bag lies flat on a plain table, closed. Inside the bag, clearly visible: one folded sheet of paper with gray lines, three plain green banknotes and one simple blank ID card with a small gray portrait shape. One hand comes in from the bottom right and slides an orange zipper tab along the top edge of the bag. Exactly one hand, one arm, five fingers, no face."),
}
ICON=" One single small illustrated icon, centered, soft rounded 3D-like flat illustration with gentle shading, warm sunrise orange, sage green and deep navy palette, no face, no text, no letters, plain fully transparent background."
I={'i-moneygone':"An open empty navy blue wallet, wide open, with one single green banknote flying away from it."+ICON,
'i-lockname':"A plain blank ID card with a simple gray portrait shape, and one closed orange padlock in front of its corner."+ICON,
'i-papersheet':"One sheet of white paper with a few navy lines, held on a sage green clipboard, with one orange pencil across it."+ICON}
out={}
for k,(kind,scene) in S.items():
    frame='whole bodies fully in frame with margin around them' if kind else 'the subject centered and fully in frame'
    out[k]=scene+' '+b.P.format(who=b.ONE if kind else '',frame=frame)
out.update(I)
if __name__=='__main__':
    json.dump(out,open(os.path.join(D,'batch14-money.json'),'w'),indent=0);print(len(out))
