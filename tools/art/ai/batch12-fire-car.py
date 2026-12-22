# Step pictures for "Fire or smoke at home" and "Car sinking in water" in src/lib/more-cards.ts.
# Same look as batch11-gaps.py. Writes the full prompts to batch12-fire-car.json.
import importlib.util,json,os
D=os.path.dirname(os.path.abspath(__file__))
sp=importlib.util.spec_from_file_location('b11',os.path.join(D,'batch11-gaps.py'));b=importlib.util.module_from_spec(sp);sp.loader.exec_module(b)
CAR="The car is a small navy blue car floating level in calm blue water, seen from the side, the water reaching only the bottom of its doors. "
S={
'house-fire-0':(0,"Inside a home hallway: exactly one adult in a sage green shirt cups one hand beside their open mouth and shouts, waving the other arm toward an open front door. One adult in a blue t-shirt and one child in an orange shirt walk quickly to the door with empty hands. A round white smoke alarm on the ceiling with small sound waves. A little gray smoke at the ceiling. Everyone wears shoes."),
'house-fire-1':(1,"Side view: the person crawls on hands and knees along the floor toward an open door on the right. A thick layer of gray smoke fills the upper half of the room, above the person. The air near the floor is clear."),
'house-fire-2':(1,"The person kneels low in front of a closed wooden door and touches it with the back of one hand. Orange glow and thin gray smoke come through the gap at the bottom of the door."),
'house-fire-3':(1,"In a hallway, the person crouches and pulls a wooden door closed behind them by its handle. The door is almost shut. Gray smoke stays behind the door in the other room."),
'house-fire-4':(1,"The person lies stretched out flat on their side on the floor, rolling over, with their hands covering their face. A few tiny orange flames on the lower part of their trouser leg are going out with small gray puffs. A curved orange arrow above them shows the rolling direction. Calm, not gory, no burns shown."),
'house-fire-5':(1,"The person kneels on the floor inside a bedroom and pushes a rolled wet blue towel into the gap under a closed wooden door. Thin gray smoke curls stay outside at the bottom of the door. A window with a curtain is in the wall behind."),
'house-fire-6':(0,"Seen from outside a house wall: exactly one adult in a sage green shirt leans at an upstairs window that is open, and waves a white cloth with one hand. The other hand holds a lit flashlight. Exactly two arms. The adult looks calm. No flames."),
'house-fire-7':(0,"Seen from outside, a two-story house wall: exactly one adult in a sage green shirt, dark gray trousers and shoes hangs by both hands from the sill of an open upstairs window, facing the wall, arms fully straight, feet pointing down. On the grass right below lies a thick pile of pillows, blankets and a mattress. Exactly two arms and two legs."),
'house-fire-8':(0,"Outside at a tall green tree far from a small house, exactly three people stand together: one adult in a sage green shirt points with one finger, counting one adult in a blue t-shirt and one child in an orange shirt. All calm, all wearing shoes. Far in the background, the small house has gray smoke rising from its roof."),
'car-water-0':(0,"Close-up inside a car: exactly one adult in a sage green shirt sits in the driver's seat and presses the red button of the seat belt buckle with one hand. The belt comes loose. Blue water is visible outside, low, below the side window. Exactly two arms."),
'car-water-1':(0,CAR+"The back side window is fully open. A bold orange arrow points from the open back window outward. All doors are closed. One adult in a sage green shirt is inside, in the front seat, turned toward the open back window."),
'car-water-2':(0,"Close-up from inside a car: one hand presses a small orange spring-loaded window-breaker tool against the lower front corner of a car's side window. The glass has a web of small cracks spreading from the tool. Blue water outside is low, below the window. Exactly one hand, five fingers, no faces."),
'car-water-3':(0,CAR+"The back side window is fully open. Inside, one adult in a sage green shirt helps one child in an orange shirt climb out through the open back window. The child is halfway out, head and arms outside. Exactly one adult and one child. All doors are closed."),
'car-water-4':(0,CAR+"The back side window is fully open. Exactly one adult in a sage green shirt climbs out through the open back window, upper body outside, both hands on the roof edge. All doors are closed. Nobody else."),
'car-water-5':(0,"A navy blue car in brown moving floodwater, the water up to its door handles. Exactly one adult in a sage green shirt and exactly one child in an orange shirt sit close together safely on top of the car's roof. The adult waves one arm for help. No one is in the water."),
'car-water-6':(0,"Cutaway side view of a navy blue car completely under water, inside full of blue water. Exactly one adult in a sage green shirt inside holds their breath with puffed cheeks and closed lips and pushes the front door open with both hands. The door is slightly open. Small bubbles rise up. Calm, not scary."),
'car-water-7':(0,"On a grassy lake shore, exactly one adult in a sage green shirt wraps a thick orange blanket around one child who sits on the grass. Wet clothes lie beside them. Calm blue water behind them, no car."),
}
ICON=" One single small illustrated icon, centered, soft rounded 3D-like flat illustration with gentle shading, warm sunrise orange, sage green and deep navy palette, no face, no text, no letters, plain fully transparent background."
I={'i-housefire':"A small cozy house with a sage green roof and orange flames and a puff of gray smoke coming out of its window and roof."+ICON,
'i-carwater':"A small navy blue car seen from the side, floating half under blue waves, the water covering its wheels and the bottom of its doors."+ICON}
out={}
for k,(kind,scene) in S.items():
    who={2:b.TWO,1:b.ONE,0:''}[kind]
    frame='whole bodies fully in frame with margin around them' if kind else 'the subject centered and fully in frame'
    out[k]=scene+' '+b.P.format(who=who,frame=frame)
out.update(I)
if __name__=='__main__':
    json.dump(out,open(os.path.join(D,'batch12-fire-car.json'),'w'),indent=0);print(len(out))
