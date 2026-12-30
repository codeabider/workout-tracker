import type { MuscleArea } from '../lib/metrics'

/**
 * Plain-English form guides for every exercise in the catalog. Each guide is
 * short enough to read between sets and covers why, setup, execution, what
 * clean form looks like, common mistakes, and breathing.
 */
export interface ExerciseGuide {
  /** One sentence on why the movement is worth doing. */
  why: string
  /** What you need and how the load is counted. */
  equipment: string
  /** Primary muscle area (strength exercises only). */
  area?: MuscleArea
  /** How to set up your body and equipment before the first rep. */
  setup: string
  /** Execution steps, in order. */
  steps: string[]
  /** What a clean rep looks like. */
  standard: string
  /** Common mistakes to avoid. */
  mistakes: string[]
  /** Simple breathing cue. */
  breathing: string
}

export const EXERCISE_GUIDES: Record<string, ExerciseGuide> = {
  'pull-ups': {
    why: 'Builds a stronger back, grip, and shoulders with no equipment beyond a bar.',
    equipment: 'Pull-up bar. Bodyweight only — log total reps per set.',
    area: 'back',
    setup: 'Grip the bar slightly wider than shoulder-width with palms facing away. Hang with arms straight and shoulders pulled down away from your ears.',
    steps: [
      'Pull your elbows down toward your ribs and lift your chest toward the bar.',
      'Keep your chin up and squeeze your shoulder blades together at the top.',
      'Lower slowly until your arms are straight again without swinging.',
    ],
    standard: 'Full hang to chin over the bar, controlled on the way down, no kicking or swinging.',
    mistakes: ['Half reps that stop short of the top', 'Kipping or swinging to get up', 'Shrugging shoulders up to the ears'],
    breathing: 'Breathe out as you pull up, breathe in as you lower.',
  },
  'dumbbell-floor-press': {
    why: 'A shoulder-friendly chest and triceps press you can do with dumbbells and the floor.',
    equipment: 'Two dumbbells. Weight is logged per hand.',
    area: 'chest',
    setup: 'Lie on your back with knees bent and feet flat. Hold a dumbbell in each hand over your chest with palms facing your feet.',
    steps: [
      'Lower both dumbbells until your upper arms touch the floor gently.',
      'Pause briefly without resting your elbows on the floor.',
      'Press the dumbbells back up over your chest until your arms are nearly straight.',
    ],
    standard: 'Elbows touch the floor softly, wrists stay stacked over elbows, both arms move together.',
    mistakes: ['Bouncing elbows off the floor', 'Flaring elbows straight out to the sides', 'Pressing unevenly with one arm'],
    breathing: 'Breathe in as you lower, breathe out as you press up.',
  },
  'decline-push-ups': {
    why: 'Pushes your upper chest and shoulders harder than a standard push-up.',
    equipment: 'A sturdy bench, step, or sofa edge. Bodyweight only.',
    area: 'chest',
    setup: 'Place your feet on the raised surface and your hands on the floor slightly wider than shoulders. Keep your body in one straight line from head to heels.',
    steps: [
      'Bend your elbows and lower your chest until it is a fist above the floor.',
      'Keep your elbows about 45 degrees from your ribs, not flared straight out.',
      'Press through your palms back to the top and squeeze your chest.',
    ],
    standard: 'Straight body line, chest close to the floor, no sagging hips or head dropping first.',
    mistakes: ['Hips dipping or piking up', 'Hands too far forward', 'Only going halfway down'],
    breathing: 'Breathe in as you lower, breathe out as you push up.',
  },
  'single-arm-dumbbell-row': {
    why: 'Builds your back and fixes left-right strength differences with one arm at a time.',
    equipment: 'One dumbbell and a bench or sturdy chair. Weight is logged per hand for the working arm.',
    area: 'back',
    setup: 'Place one hand and one knee on the bench, back flat and parallel to the floor. Let the dumbbell hang straight down from your shoulder.',
    steps: [
      'Pull the dumbbell toward your hip by driving your elbow back, not your hand.',
      'Squeeze your shoulder blade at the top for a second.',
      'Lower with control until your arm is straight again.',
    ],
    standard: 'Elbow leads the pull, torso stays square to the floor, no twisting or jerking.',
    mistakes: ['Rotating your torso to lift the weight', 'Shrugging the shoulder toward your ear', 'Pulling toward your chest instead of your hip'],
    breathing: 'Breathe out as you row up, breathe in as you lower.',
  },
  'ez-bar-romanian-deadlift': {
    why: 'Strengthens hamstrings and glutes while teaching you to hinge safely at the hips.',
    equipment: 'EZ bar with plates. Weight is logged as the total bar load.',
    area: 'legs',
    setup: 'Stand tall with feet hip-width apart and hold the bar in front of your thighs with palms facing you. Soften your knees slightly.',
    steps: [
      'Push your hips back and lower the bar along your legs.',
      'Stop when you feel a strong stretch in your hamstrings, usually around knee height.',
      'Drive your hips forward to stand back up and squeeze your glutes.',
    ],
    standard: 'Back stays flat, bar stays close to your legs, knees bend a little but do not turn it into a squat.',
    mistakes: ['Rounding your lower back', 'Letting the bar drift away from your legs', 'Squatting down instead of hinging'],
    breathing: 'Breathe in on the way down, breathe out as you stand up.',
  },
  'dumbbell-lateral-raise': {
    why: 'Targets the side of your shoulders for a broader upper body.',
    equipment: 'Two light dumbbells. Weight is logged per hand.',
    area: 'shoulders',
    setup: 'Stand tall with a dumbbell at each side, palms facing your thighs, elbows slightly bent.',
    steps: [
      'Raise both arms out to the sides until they are about shoulder height.',
      'Lead with your elbows and keep your wrists level with them.',
      'Lower slowly back to your thighs.',
    ],
    standard: 'Stop around shoulder height, no swinging, shoulders stay down away from your ears.',
    mistakes: ['Swinging the weights up with momentum', 'Raising above shoulder height', 'Shrugging your traps'],
    breathing: 'Breathe out as you raise, breathe in as you lower.',
  },
  'ab-rollout': {
    why: 'Trains your core to stay braced while your arms move overhead.',
    equipment: 'Ab wheel or a barbell with plates. Bodyweight only.',
    area: 'core',
    setup: 'Kneel on a pad with the wheel under your shoulders. Brace your abs and tuck your pelvis slightly.',
    steps: [
      'Roll the wheel forward slowly while keeping your back flat.',
      'Go only as far as you can without your lower back arching.',
      'Pull the wheel back toward your knees using your abs.',
    ],
    standard: 'Hips and ribs move together, lower back never sags, movement stays slow.',
    mistakes: ['Letting your lower back arch', 'Rolling too far too soon', 'Pulling back with your arms only'],
    breathing: 'Breathe out as you roll out, breathe in as you return.',
  },
  'ez-bar-squat': {
    why: 'Builds leg and glute strength with the bar held in a comfortable front position.',
    equipment: 'EZ bar with plates. Weight is logged as the total bar load.',
    area: 'legs',
    setup: 'Stand with feet shoulder-width apart. Hold the bar across the front of your shoulders with elbows pointing forward.',
    steps: [
      'Push your hips back and bend your knees, keeping your chest tall.',
      'Lower until your thighs are about parallel to the floor, or as deep as you can control.',
      'Drive through your whole foot to stand back up.',
    ],
    standard: 'Knees track over your toes, heels stay down, chest stays up, depth is consistent.',
    mistakes: ['Heels lifting off the floor', 'Knees caving inward', 'Rounding your upper back'],
    breathing: 'Breathe in as you lower, breathe out as you stand up.',
  },
  'ez-bar-row': {
    why: 'Builds back thickness and posture with a joint-friendly grip.',
    equipment: 'EZ bar with plates. Weight is logged as the total bar load.',
    area: 'back',
    setup: 'Stand with feet hip-width apart, hinge forward about 45 degrees, and hold the bar with palms facing you.',
    steps: [
      'Pull the bar toward your belly button by driving your elbows back.',
      'Squeeze your shoulder blades together at the top.',
      'Lower the bar with control until your arms are straight.',
    ],
    standard: 'Torso stays still, back stays flat, bar comes to your waist rather than your chest.',
    mistakes: ['Standing up taller to lift the bar', 'Using momentum to bounce the bar', 'Rounding your lower back'],
    breathing: 'Breathe out as you row up, breathe in as you lower.',
  },
  'ez-bar-glute-bridge': {
    why: 'Activates your glutes and hamstrings without loading your spine.',
    equipment: 'EZ bar with plates and a mat. Weight is logged as the total bar load.',
    area: 'legs',
    setup: 'Lie on your back with knees bent and feet flat, hip-width apart. Rest the bar across your hips with your hands holding it in place.',
    steps: [
      'Press through your heels and lift your hips until your body forms a straight line from knees to shoulders.',
      'Squeeze your glutes hard at the top for a second.',
      'Lower your hips slowly until they are just above the floor.',
    ],
    standard: 'Hips finish level, ribs stay down, knees stay over your feet.',
    mistakes: ['Arching your lower back at the top', 'Pushing through your toes instead of heels', 'Knees drifting apart or inward'],
    breathing: 'Breathe out as you lift, breathe in as you lower.',
  },
  'resistance-band-hamstring-curl': {
    why: 'Strengthens hamstrings and knee stability using a band.',
    equipment: 'Resistance band anchored low. Bodyweight/band only.',
    area: 'legs',
    setup: 'Lie face down with the band around one ankle and anchored in front of you. Keep your hips pressed into the floor.',
    steps: [
      'Curl your heel toward your glute against the band tension.',
      'Squeeze the back of your thigh at the top.',
      'Lower slowly with control to nearly straight.',
    ],
    standard: 'Hips stay down, thigh stays still, only the knee bends.',
    mistakes: ['Lifting your hip to help the leg curl', 'Letting the band snap the leg back', 'Using a range so short it barely bends the knee'],
    breathing: 'Breathe out as you curl, breathe in as you lower.',
  },
  'dumbbell-standing-calf-raise': {
    why: 'Builds lower-leg strength and ankle stability for walking and running.',
    equipment: 'Two dumbbells. Weight is logged per hand.',
    area: 'legs',
    setup: 'Stand tall holding a dumbbell at each side, feet hip-width apart. Use a wall for balance if needed.',
    steps: [
      'Press through the balls of your feet and rise onto your toes as high as you can.',
      'Pause at the top and squeeze your calves.',
      'Lower slowly until your heels touch the floor.',
    ],
    standard: 'Full height at the top, steady lowering, knees stay soft and straight.',
    mistakes: ['Bouncing up and down quickly', 'Rolling ankles outward', 'Bending knees to jump up'],
    breathing: 'Breathe out as you rise, breathe in as you lower.',
  },
  'ez-bar-curl': {
    why: 'The classic arm builder for biceps and forearms with a comfortable wrist angle.',
    equipment: 'EZ bar with plates. Weight is logged as the total bar load.',
    area: 'arms',
    setup: 'Stand tall holding the bar at shoulder width with palms facing up. Keep your elbows close to your ribs.',
    steps: [
      'Curl the bar up toward your shoulders without moving your upper arms.',
      'Squeeze your biceps at the top for a second.',
      'Lower slowly until your arms are nearly straight.',
    ],
    standard: 'Elbows stay pinned at your sides, torso stays still, full range of motion.',
    mistakes: ['Swinging your torso to lift the bar', 'Letting elbows drift forward', 'Stopping halfway down'],
    breathing: 'Breathe out as you curl up, breathe in as you lower.',
  },
  'ez-bar-overhead-triceps-extension': {
    why: 'Stretches and strengthens the triceps, the muscles that straighten your elbows.',
    equipment: 'EZ bar with plates. Weight is logged as the total bar load.',
    area: 'arms',
    setup: 'Stand tall holding the bar overhead with a narrow grip, palms facing up. Keep your elbows pointing forward, near your head.',
    steps: [
      'Bend your elbows to lower the bar behind your head.',
      'Stop when your forearms reach about 90 degrees or when you feel a stretch.',
      'Extend your elbows to press the bar back overhead.',
    ],
    standard: 'Upper arms stay still and close to your head, no flaring elbows, controlled lowering.',
    mistakes: ['Letting elbows flare wide', 'Arch your lower back to press', 'Using too much weight and losing control'],
    breathing: 'Breathe in as you lower, breathe out as you press up.',
  },
  'dumbbell-weighted-crunch': {
    why: 'Adds resistance to your abs to build trunk strength.',
    equipment: 'One dumbbell. Weight is logged per hand (one weight held).',
    area: 'core',
    setup: 'Lie on your back with knees bent and feet flat. Hold the dumbbell against your chest or above your shoulders.',
    steps: [
      'Curl your shoulders and upper back off the floor by narrowing the space between your ribs and hips.',
      'Pause and squeeze your abs at the top.',
      'Lower slowly until your shoulders are just off the floor.',
    ],
    standard: 'Lower back stays on the floor, movement is slow, chin stays away from your chest.',
    mistakes: ['Pulling on your neck', 'Sitting all the way up into a hip hinge', 'Using momentum to bounce up'],
    breathing: 'Breathe out as you crunch up, breathe in as you lower.',
  },
  'side-plank': {
    why: 'Builds side core and hip stability that protects your lower back.',
    equipment: 'Mat. Bodyweight only — log seconds per set.',
    area: 'core',
    setup: 'Lie on your side, prop yourself on your forearm with your elbow under your shoulder. Stack your feet and lift your hips.',
    steps: [
      'Raise your hips until your body forms a straight line from head to feet.',
      'Brace your abs and squeeze your glutes while breathing normally.',
      'Hold for the target time, then lower with control.',
    ],
    standard: 'Straight line head to feet, hips level and lifted, no sagging toward the floor.',
    mistakes: ['Hips dropping toward the floor', 'Leaning forward or back', 'Holding your breath'],
    breathing: 'Breathe slowly and steadily throughout the hold.',
  },
  'ez-bar-kneeling-shoulder-press': {
    why: 'Builds overhead pressing strength while kneeling removes the urge to use your legs.',
    equipment: 'EZ bar with plates and a pad. Weight is logged as the total bar load.',
    area: 'shoulders',
    setup: 'Kneel tall on a pad with the bar resting across the front of your shoulders, elbows forward, grip slightly wider than shoulders.',
    steps: [
      'Brace your abs and press the bar straight overhead.',
      'Lock your arms overhead with the bar over the middle of your feet.',
      'Lower the bar with control back to your shoulders.',
    ],
    standard: 'Ribs stay down, no leaning back, bar travels straight up and down.',
    mistakes: ['Leaning back to press', 'Pressing around your head instead of straight up', 'Losing control on the way down'],
    breathing: 'Breathe out as you press up, breathe in as you lower.',
  },
  'dumbbell-fly': {
    why: 'Stretches and strengthens your chest through a wide arc.',
    equipment: 'Two dumbbells. Weight is logged per hand.',
    area: 'chest',
    setup: 'Lie on the floor with knees bent, holding a dumbbell in each hand above your chest with palms facing each other and a slight bend in your elbows.',
    steps: [
      'Open your arms in a wide arc until your upper arms touch the floor softly.',
      'Keep the same slight elbow bend the whole way.',
      'Squeeze your chest to bring the dumbbells back together above your chest.',
    ],
    standard: 'Elbow bend stays constant, weights move in an arc rather than a press, shoulders stay back and down.',
    mistakes: ['Turning it into a floor press', 'Going too heavy and losing elbow position', 'Bouncing off the floor'],
    breathing: 'Breathe in as you open your arms, breathe out as you bring them together.',
  },
  'resistance-band-face-pull': {
    why: 'Strengthens the back of your shoulders and improves posture.',
    equipment: 'Resistance band anchored at face height. Bodyweight/band only.',
    area: 'shoulders',
    setup: 'Hold the band with both hands, palms facing down, and step back until there is tension. Stand tall with arms extended in front of you.',
    steps: [
      'Pull the band toward your face by driving your elbows back and out.',
      'Finish with your hands beside your ears and thumbs pointing back.',
      'Return slowly to the start without letting the band snap forward.',
    ],
    standard: 'Elbows finish high and wide, shoulders stay down, torso stays tall without leaning back.',
    mistakes: ['Pulling with your hands instead of your elbows', 'Leaning back to create momentum', 'Letting shoulders shrug up'],
    breathing: 'Breathe out as you pull, breathe in as you return.',
  },
  'dumbbell-hammer-curl': {
    why: 'Targets your biceps and forearms with a neutral grip that is easy on the wrists.',
    equipment: 'Two dumbbells. Weight is logged per hand.',
    area: 'arms',
    setup: 'Stand tall with a dumbbell at each side, palms facing each other and elbows close to your ribs.',
    steps: [
      'Curl the dumbbells up toward your shoulders while keeping palms facing in.',
      'Squeeze your biceps and forearms at the top.',
      'Lower slowly until your arms are nearly straight.',
    ],
    standard: 'Elbows stay pinned, wrists stay neutral, no torso swing.',
    mistakes: ['Swinging your body to lift', 'Rotating wrists during the curl', 'Cutting the lowering short'],
    breathing: 'Breathe out as you curl up, breathe in as you lower.',
  },
  'dumbbell-farmer-carry': {
    why: 'Builds grip, forearms, core, and shoulders by walking under load.',
    equipment: 'Two dumbbells. Weight is logged per hand — log seconds per set.',
    area: 'full-body',
    setup: 'Stand tall with a dumbbell at each side, chest up and shoulders back. Brace your abs before you lift.',
    steps: [
      'Squeeze the handles and stand tall with the weights at your sides.',
      'Walk slowly with short, steady steps while keeping your torso upright.',
      'Set the weights down with control when the time is up.',
    ],
    standard: 'Tall posture, ribs down, no leaning or shrugging, controlled steps.',
    mistakes: ['Leaning back or to one side', 'Shrugging shoulders toward ears', 'Rushing with sloppy steps'],
    breathing: 'Breathe steadily throughout; do not hold your breath.',
  },
  cycling: {
    why: 'Low-impact cardio that builds leg endurance and raises your heart rate.',
    equipment: 'Stationary bike or road bike. Log minutes.',
    setup: 'Set the saddle so your knee is slightly bent at the bottom of the pedal stroke. Sit tall with relaxed shoulders.',
    steps: [
      'Start pedaling at an easy pace to warm up.',
      'Settle into a steady rhythm you can sustain for the session.',
      'Finish with a slow cooldown before stopping.',
    ],
    standard: 'Steady cadence, relaxed grip, knees tracking forward, breathing at a conversational level or as planned.',
    mistakes: ['Saddle too low causing knee pinching', 'Leaning heavily on the handlebars', 'Starting too hard and fading'],
    breathing: 'Breathe steadily; keep it deep and rhythmic.',
  },
  'indoor-walking': {
    why: 'Easy everyday cardio you can do indoors regardless of the weather.',
    equipment: 'Indoor walking pad, treadmill, or simply walking in place. Log minutes.',
    setup: 'Stand tall with relaxed shoulders and arms. Use a rail or nearby surface for balance if needed.',
    steps: [
      'Begin at an easy pace to warm up.',
      'Walk at a steady, brisk pace with natural arm swing.',
      'Slow down for the last minute to cool down.',
    ],
    standard: 'Comfortable stride, tall posture, light heel-to-toe steps.',
    mistakes: ['Overstriding and landing hard on the heels', 'Hunching over a screen', 'Holding on and leaning while walking'],
    breathing: 'Breathe naturally and just a little deeper than at rest.',
  },
  'incline-walk': {
    why: 'A gentle post-dinner walk on a slight incline helps digestion and easy calorie burn.',
    equipment: 'Treadmill or walking pad with incline. Log minutes.',
    setup: 'Set a low incline (around 5–10%) and a comfortable walking pace. Stand tall with relaxed arms.',
    steps: [
      'Start at an easy pace and let your breathing settle.',
      'Maintain steady steps without holding tightly to the rails.',
      'Cool down on a flat setting for the final minute.',
    ],
    standard: 'Conversational pace, relaxed shoulders, steady breathing.',
    mistakes: ['Going too steep or too fast right after eating', 'Leaning forward on the rails', 'Skipping the cooldown'],
    breathing: 'Breathe slowly through your nose and out through your mouth; you should be able to talk.',
  },
  stretching: {
    why: 'Full-body stretching eases stiffness and improves how well you move.',
    equipment: 'Mat. Log minutes.',
    setup: 'Find a clear space and move through the stretches slowly. Start with the areas that feel tightest.',
    steps: [
      'Hold each stretch for 20–30 seconds without bouncing.',
      'Move into a gentle stretch until you feel tension, not pain.',
      'Breathe out and sink in slightly deeper with each slow breath.',
    ],
    standard: 'Steady, relaxed positions; no sharp pain, bouncing, or breath-holding.',
    mistakes: ['Bouncing into stretches', 'Pushing into pain', 'Rushing through each position'],
    breathing: 'Breathe slowly and deeply; exhale to relax into each stretch.',
  },
  'foam-rolling': {
    why: 'Self-massage that helps tight muscles feel looser and move more comfortably.',
    equipment: 'Foam roller or massage ball. Log minutes.',
    setup: 'Place a muscle group on the roller and support yourself with your hands or other leg so you control the pressure.',
    steps: [
      'Roll slowly over the target area in long strokes.',
      'Pause for 10–20 seconds on tender spots while breathing out.',
      'Keep pressure moderate — firm, not sharp or painful.',
    ],
    standard: 'Slow, controlled rolling; never roll directly over joints or the lower back.',
    mistakes: ['Rolling too fast', 'Using too much pressure', 'Rolling over an acute injury or directly on a joint'],
    breathing: 'Breathe out when you pause on a tight spot; keep breathing steadily.',
  },
  'mobility-flow': {
    why: 'A short sequence of controlled movements that opens hips, spine, and shoulders.',
    equipment: 'Mat. Log minutes.',
    setup: 'Start seated or on all fours and move at an easy pace. Pick 4–6 movements and cycle through them.',
    steps: [
      'Move each joint gently through its full comfortable range.',
      'Hold end-range positions for 2–3 slow breaths.',
      'Link the movements smoothly without rushing.',
    ],
    standard: 'Smooth, pain-free movement with steady breathing.',
    mistakes: ['Forcing range through pain', 'Moving too fast to control', 'Holding your breath'],
    breathing: 'Breathe in to reach and out to settle deeper into each position.',
  },
  'easy-walk': {
    why: 'Low-stress movement that speeds recovery and adds easy daily activity.',
    equipment: 'Just comfortable shoes or a walking pad. Log minutes.',
    setup: 'Walk at a relaxed pace where you can easily hold a conversation.',
    steps: [
      'Start slower than you think you need to.',
      'Keep a natural stride and swing your arms loosely.',
      'Finish feeling more energised, not worn out.',
    ],
    standard: 'Conversational pace, relaxed posture, easy breathing.',
    mistakes: ['Walking too fast for an easy day', 'Staring down at your feet', 'Skipping it because it feels too short'],
    breathing: 'Breathe comfortably through your nose; you should be able to chat.',
  },
  breathing: {
    why: 'A short wind-down that calms your nervous system and helps you sleep.',
    equipment: 'A quiet spot and a timer. Log minutes.',
    setup: 'Sit or lie down comfortably. Rest one hand on your belly and relax your shoulders.',
    steps: [
      'Breathe in slowly through your nose for about 4 seconds.',
      'Breathe out gently through your mouth for about 6 seconds.',
      'Repeat, letting your shoulders and jaw relax more with each round.',
    ],
    standard: 'Slow, quiet breaths with your belly moving more than your chest.',
    mistakes: ['Breathing too fast', 'Shrugging shoulders with each inhale', 'Forcing long holds that feel like a strain'],
    breathing: 'Inhale 4 seconds, exhale 6 seconds, and repeat.',
  },
}
