# Gym Tracker - New Exercise UI Layout

## Visual Structure

### 📱 Main View (Category Selection)
```
╔════════════════════════════════════════════════════════════╗
║              GYM PROGRESS TRACKER                          ║
╠════════════════════════════════════════════════════════════╣
║  [Dashboard Stats]                                          ║
║  [Weekly Chart]                                            ║
║  [Add Exercise Input]                                      ║
╠════════════════════════════════════════════════════════════╣
║                 SELECT A MUSCLE GROUP                       ║
╠════════════════════════════════════════════════════════════╣
║  ┌────────────────────┐  ┌────────────────────┐            ║
║  │  💪 Biceps        │  │  💪 Chest          │            ║
║  │ 3 exercises       │  │ 3 exercises        │            ║
║  │ 8 workouts        │  │ 12 workouts   →    │            ║
║  └────────────────────┘  └────────────────────┘            ║
║                                                             ║
║  ┌────────────────────┐  ┌────────────────────┐            ║
║  │  🔙 Back          │  │  🦵 Legs           │            ║
║  │ 3 exercises       │  │ 3 exercises        │            ║
║  │ 10 workouts       │  │ 15 workouts   →    │            ║
║  └────────────────────┘  └────────────────────┘            ║
║                                                             ║
║  ┌────────────────────┐  ┌────────────────────┐            ║
║  │  🔱 Triceps       │  │  🎯 Shoulders      │            ║
║  │ 3 exercises       │  │ 3 exercises        │            ║
║  │ 7 workouts        │  │ 9 workouts    →    │            ║
║  └────────────────────┘  └────────────────────┘            ║
╚════════════════════════════════════════════════════════════╝

When hovering: Box lifts up, arrow moves →
On click: Transitions to detail view
```

### 📋 Detail View (Exercise List for Selected Category)
```
╔════════════════════════════════════════════════════════════╗
║ [← Back to Categories]    💪 BICEPS EXERCISES             ║
╠════════════════════════════════════════════════════════════╣
║                                                             ║
║  ┌──────────────────────────────────────────────────────┐  ║
║  │ Barbell Curls                         [Delete]       │  ║
║  │ ┌────────────────────────────────────────────────┐   │  ║
║  │ │ Personal Record:       50 kg                   │   │  ║
║  │ │ 10 reps × 3 sets                              │   │  ║
║  │ └────────────────────────────────────────────────┘   │  ║
║  │                                                      │  ║
║  │ Workouts logged: 8                                  │  ║
║  │                                                      │  ║
║  │ [📝 Log Workout]  [📊 History]                      │  ║
║  └──────────────────────────────────────────────────────┘  ║
║                                                             ║
║  ┌──────────────────────────────────────────────────────┐  ║
║  │ Dumbbell Curls                        [Delete]       │  ║
║  │ ┌────────────────────────────────────────────────┐   │  ║
║  │ │ Personal Record:       25 kg                   │   │  ║
║  │ │ 12 reps × 3 sets                              │   │  ║
║  │ └────────────────────────────────────────────────┘   │  ║
║  │                                                      │  ║
║  │ Workouts logged: 6                                  │  ║
║  │                                                      │  ║
║  │ [📝 Log Workout]  [📊 History]                      │  ║
║  └──────────────────────────────────────────────────────┘  ║
║                                                             ║
║  ┌──────────────────────────────────────────────────────┐  ║
║  │ Cable Curls                           [Delete]       │  ║
║  │ ┌────────────────────────────────────────────────┐   │  ║
║  │ │ Personal Record:       30 kg                   │   │  ║
║  │ │ 15 reps × 3 sets                              │   │  ║
║  │ └────────────────────────────────────────────────┘   │  ║
║  │                                                      │  ║
║  │ Workouts logged: 4                                  │  ║
║  │                                                      │  ║
║  │ [📝 Log Workout]  [📊 History]                      │  ║
║  └──────────────────────────────────────────────────────┘  ║
║                                                             ║
╚════════════════════════════════════════════════════════════╝

Navigate back: Click "← Back to Categories" button
New workout: Click "Log Workout" on any exercise
```

## Color Scheme

### Category Boxes
- **Gradient Background:** Purple (#667eea → #764ba2)
- **Text Color:** White
- **Hover Effect:** Lifts up with shadow
- **Icon Size:** 2.5em emoji

### Exercise Cards
- **Background:** Light gray (#f8f9fa)
- **Border:** Light gray with hover highlight (#667eea)
- **PR Box:** Same gradient as categories
- **Buttons:**
  - Log: Purple gradient (White text)
  - History: Outlined purple (#f0f3ff background)
  - Delete: Red (#ff6b6b)

## Responsive Breakpoints

### Desktop (> 1200px)
- Category boxes: 4 per row
- Exercise cards: 3 per row

### Tablet (768px - 1024px)
- Category boxes: 2-3 per row
- Exercise cards: 2 per row

### Mobile (< 768px)
- Category boxes: 1 per row (full width with padding)
- Exercise cards: 1 per row
- Buttons: Full width stacked vertically

## Interactive Elements

### Category Box Interactions
```
Normal:      Hover:       Click:
┌────────┐   ┌────────┐   → Detail View
│ Biceps │   │ Biceps │↑   (Smooth transition)
│ 3 ex   │   │ 3 ex   │    
│ 8 work │   │ 8 work │    
└────────┘   └────────┘    
```

### Exercise Card Interactions
```
Log Workout Button:
  Click → Modal form appears
         → Select date, weight, reps, sets, notes
         → Submit → Updated to history

History Button:
  Click → History modal/panel
         → Show all past workouts
         → View weekly breakdown
         → See trending data

Delete Button:
  Click → Confirmation dialog
         → Remove exercise and all workouts
```

## Animation & Transitions

### Slide In Animation (Cards)
```
Initial:     During:      Final:
Opacity: 0   Opacity: 50%  Opacity: 100%
Y: +10px     Y: +5px       Y: 0px
```

### Hover Effects
```
Category Box:
  - Transform: translateY(-5px)
  - Shadow: Expands from 0.2 to 0.4
  - Arrow: translateX(+5px)

Button Hover:
  - Background: Darken
  - Transform: translateY(-2px)
  - Shadow: Expands
```

## Data Display

### Category Statistics
- **Exercises:** Count of exercises in that muscle group
- **Workouts:** Total workouts logged across all exercises in group
- **Icon:** Emoji representing muscle group

### Exercise Information
- **Personal Record:** Highest weight with reps & sets
- **Workouts Logged:** Total number of workout sessions
- **Action Buttons:** Log new, view history, delete

## Default Categories & Exercises

```
Biceps (💪)
├── Barbell Curls
├── Dumbbell Curls
└── Cable Curls

Chest (💪)
├── Bench Press
├── Dumbbell Press
└── Incline Press

Back (🔙)
├── Barbell Rows
├── Pull-ups
└── Lat Pulldowns

Legs (🦵)
├── Squats
├── Deadlifts
└── Leg Press

Triceps (🔱)
├── Tricep Dips
├── Tricep Pushdowns
└── Overhead Press

Shoulders (🎯)
├── Shoulder Press
├── Lateral Raises
└── Face Pulls

Core (⭕)
├── Crunches
├── Planks
└── Leg Raises
```

## Accessibility Features

✅ **Semantic HTML:** Proper heading hierarchy, button roles
✅ **Color Contrast:** WCAG AA compliant
✅ **Focus States:** Visible keyboard navigation
✅ **Touch Targets:** Buttons sized for mobile (44px minimum)
✅ **Animations:** Respect prefers-reduced-motion
