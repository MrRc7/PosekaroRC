const rawPoses=`Shoulder glance|Women|Beach|Candid|Standing|Everyday|Dress flowing behind, head turned back
Power seat|Women|Studio|Editorial|Seated|Everyday|Suit, elbows on knees on a box
Meadow stroll|Women|Park|Candid|Moving|Everyday|Walking with one hand on skirt
Café pause|Women|Café|Relaxed|Seated|Everyday|Side seat on stool, chin on hand
City stride|Women|City|Editorial|Moving|Everyday|Walking in a long coat
Window light|Women|Home|Relaxed|Seated|Everyday|Cross legged with hands in lap
The wall lean|Men|City|Editorial|Standing|Everyday|Sunglasses, one hand in pocket, ankles crossed
Easy lean|Men|Studio|Candid|Seated|Everyday|Leaning forward on stool with hands together
Waterline walk|Men|Beach|Relaxed|Moving|Everyday|Walking in shorts looking down
Morning cup|Men|Café|Relaxed|Standing|Everyday|Holding a mug in both hands
On the steps|Men|City|Relaxed|Seated|Everyday|Sitting with wrist draped over knee
Loose fold|Men|Park|Relaxed|Standing|Everyday|Arms folded and one foot crossed
Airplane arms|Kids|Park|Playful|Moving|Everyday|Running with arms wide
Tiny driver|Kids|Studio|Playful|Seated|Everyday|Sitting with a toy car
Peekaboo|Kids|City|Playful|Standing|Everyday|Peeking around a corner
Shell search|Kids|Beach|Candid|Low|Everyday|Crouched reaching for a shell
Bear hug|Kids|Home|Relaxed|Seated|Everyday|Seated hugging teddy bear
Leaf finder|Kids|Park|Playful|Standing|Everyday|Leaf beside cheek
One hip|Women|Studio|Editorial|Standing|Everyday|One hand in hair and one at waist
Sky reach|Women|Beach|Relaxed|Standing|Everyday|Arms reaching overhead
Off duty|Women|City|Relaxed|Standing|Everyday|Arms folded and legs crossed
Cuff check|Men|Studio|Editorial|Standing|Everyday|Adjusting shirt cuff
Jacket toss|Men|City|Candid|Moving|Everyday|Walking with jacket over shoulder
Lace up|Men|Park|Sporty|Low|Fitness|Crouched tying a shoe
Skip along|Kids|Park|Candid|Moving|Everyday|Skipping with one hand raised
Game day|Kids|Park|Sporty|Standing|Everyday|Holding a ball at one hip
Victory seat|Kids|Home|Playful|Seated|Everyday|Arms raised on stool
Soft focus|Women|Café|Relaxed|Seated|Portrait|Cheek resting on one hand
Collar turn|Men|Studio|Editorial|Standing|Portrait|Hand on jacket collar
Mirror check|Women|Home|Candid|Standing|Selfie|Phone in one hand and other hand in hair
Cap tilt|Men|City|Relaxed|Standing|Portrait|Side profile holding cap brim
Chin frame|Women|Café|Playful|Seated|Portrait|Chin resting on both palms
Mirror glance|Men|Home|Relaxed|Standing|Selfie|Holding phone in front of mirror
Looking back|Women|Beach|Editorial|Standing|Portrait|Over shoulder profile
Shade shift|Men|Beach|Candid|Standing|Portrait|Lifting sunglasses with one hand
Peace sign|Women|Home|Playful|Standing|Selfie|Two fingers beside eye
Hand in hand|Pairs|City|Candid|Moving|Couple|Two people walking together
Side by side|Pairs|Park|Relaxed|Standing|Couple|One head resting on shoulder
Slow dance|Pairs|Beach|Candid|Moving|Couple|Dancing close together
Back to back|Pairs|Studio|Editorial|Standing|Friends|Two friends arms crossed
Best mates|Pairs|City|Relaxed|Standing|Friends|Arms around shoulders
Quiet steps|Pairs|City|Relaxed|Seated|Couple|Sitting together on steps
Close embrace|Pairs|Home|Relaxed|Standing|Couple|One person embracing another from behind
In sync|Pairs|Beach|Playful|Moving|Friends|Two friends jumping together
Linked arms|Pairs|Park|Candid|Moving|Friends|Walking away arm in arm
Side stretch|Women|Gym|Sporty|Standing|Fitness|One arm arcing overhead
Morning run|Men|Park|Sporty|Moving|Fitness|Jogging toward the camera
Tree pose|Women|Park|Sporty|Standing|Fitness|One foot lifted, palms together
Quad stretch|Men|Gym|Sporty|Standing|Fitness|Holding one foot behind
Mat walk|Women|Gym|Sporty|Moving|Fitness|Yoga mat under one arm
Step up|Men|Gym|Sporty|Standing|Fitness|One foot on raised box
Grand leap|Women|Studio|Editorial|Moving|Fitness|Dancing leap
Low squat|Men|Gym|Sporty|Low|Fitness|Low squat with arms forward
Ponytail|Women|Gym|Candid|Standing|Fitness|Hands tying up hair
Street trio|Groups|City|Editorial|Standing|Group|Three friends standing in a row
Sunday walk|Groups|Park|Relaxed|Moving|Group|Three women strolling together
Play date|Groups|Home|Playful|Seated|Group|Three children sitting with toys
Out together|Groups|City|Candid|Moving|Group|Three friends mid stride
Family fun|Groups|Park|Playful|Moving|Group|Family with two kids leaping
Team photo|Groups|Park|Sporty|Standing|Group|Two adults and a child with a ball
Warmup|Groups|Gym|Sporty|Standing|Group|Three friends stretching
Studio trio|Groups|Studio|Editorial|Seated|Group|Three seated adults
The lineup|Groups|Studio|Relaxed|Standing|Group|Four friends side by side`;
const entries=rawPoses.split('\n').map((row,id)=>{const [title,who,scene,style,position,type,alt]=row.split('|');return {id,title,who,scene,style,position,type,alt}});
const featured=[0,10,12,28,38,18,22,27,2,6,59,58,56,16,45,39,7,29,31,33,8,19,43,14,4,21,5,11,35,17,46];
const library=featured.map(i=>entries[i]).concat(entries.filter(p=>!featured.includes(p.id)));
