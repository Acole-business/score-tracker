# Score Tracker - Design Guidelines

## Design Approach
**Selected System:** Material Design 3
**Rationale:** This is a utility-focused, information-dense application requiring efficient data entry and clear score visualization. Material Design provides excellent patterns for forms, tables, and data display while maintaining accessibility.

## Core Design Elements

### Typography
- **Primary Font:** Inter (Google Fonts) - excellent readability for data
- **Display/Headers:** 24-32px, font-weight 600
- **Section Headers:** 18-20px, font-weight 500
- **Body Text:** 16px, font-weight 400
- **Data/Scores:** 18-20px, font-weight 500 (for emphasis)
- **Labels/Captions:** 14px, font-weight 400

### Layout System
**Spacing Units:** Consistent use of Tailwind units: 2, 4, 6, 8, 12, 16, 24
- Component padding: p-4 to p-6
- Section spacing: space-y-6 to space-y-8
- Card gaps: gap-4
- Container max-width: max-w-7xl for main content areas

## Component Library

### Navigation
**Admin Navigation:** Vertical sidebar (fixed, w-64) with sections:
- Dashboard
- Schools Management
- Teams Management  
- Score Entry
- Results/Standings
- User Management

**User Navigation:** Top horizontal navbar with:
- Logo/Home
- Scores
- Standings
- My Team (if applicable)
- User profile dropdown

### Forms & Data Entry
**Score Entry Card:** Structured layout with clear sections:
- Match header (schools, date, category selector)
- Baker Games section (2 games, large number inputs)
- Individual Games section (expandable player list with 2 game columns)
- Totals/Calculation display (auto-calculated, read-only)
- Submit/Save buttons

**Input Fields:** 
- Standard outlined text inputs with floating labels
- Number steppers for score entry (large touch targets)
- Dropdowns for school/team/category selection
- Date/time pickers with calendar overlays

### Data Display
**Score Cards:** Elevated cards (shadow-md) showing:
- Team badges/names
- Score breakdown by game type
- Total scores prominently displayed
- Match metadata (date, location, category)

**Standings Table:** Clean, sortable table with:
- Sticky header row
- Alternating row backgrounds for readability
- Sortable columns (team, wins, losses, total pins)
- Responsive: stack on mobile

**Category Tabs:** Material tabs for switching between:
- Boys Varsity / Girls Varsity
- Active state with bottom border indicator

### Admin Components
**School/Team Cards:** Grid layout (grid-cols-1 md:grid-cols-2 lg:grid-cols-3) with:
- School name/logo placeholder
- Quick stats (teams, recent scores)
- Edit/Delete action buttons

**User Management Table:** Data table with:
- Email, role, last login columns
- Action buttons (edit permissions, remove)
- Add new user button (top-right)

### Authentication
**Login Page:** Centered card (max-w-md) with:
- App logo/name
- Email input
- Password input
- Login button (full-width)
- Clean, focused design

### Overlays
**Modals:** For confirmations, detailed views, and quick edits
- Centered overlay with backdrop blur
- Close button (top-right)
- Action buttons (bottom-right, consistent placement)

**Success/Error Notifications:** Toast messages (top-right corner)
- Auto-dismiss after 5 seconds
- Icon + message format

## Layout Patterns

**Admin Dashboard:** 2-column grid for stat cards, full-width table below
**Score Entry:** Single column form with clear section divisions
**Results/Standings:** Tabs + filterable table/card view
**User Side:** Hero banner with latest scores, filterable score list below

## Accessibility
- All inputs have associated labels
- Tab navigation fully functional
- Focus states clearly visible (ring-2 ring-offset-2)
- Sufficient contrast for all text
- ARIA labels for icon-only buttons