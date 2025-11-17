# Go3Axe Task Manager (GTM) - Design Guidelines

## Design Approach

**System:** Custom Dark Mode Design adhering strictly to user specifications
**Justification:** Utility-focused productivity application with explicit brand requirements defined in PRD

## Core Design Principles

### Brand Identity (Non-Negotiable)
- **Primary Theme:** Dark Mode throughout entire application
- **Accent Color:** Verde Neon (emerald-500) for primary actions, highlights, and interactive elements
- **Dark Backgrounds:** Use slate-900, slate-800, gray-900 for main containers
- **Card Backgrounds:** slate-800 or gray-800 for elevated surfaces
- **Text Hierarchy:** white for primary text, slate-300 for secondary, slate-400 for tertiary

## Typography System

**Font Stack:** Inter or similar modern sans-serif via Google Fonts CDN
- **Headings:** 
  - Page titles: text-2xl or text-3xl, font-bold, text-white
  - Section headers: text-xl, font-semibold, text-white
  - Card titles: text-lg, font-medium, text-white
- **Body Text:** text-base, text-slate-300
- **Labels/Metadata:** text-sm, text-slate-400
- **User ID Display:** mono font (font-mono), text-xs, text-emerald-500

## Layout System

**Spacing Primitives:** Tailwind units of 2, 4, 6, and 8 (e.g., p-4, gap-6, mb-8)
- **Container Padding:** p-6 on mobile, p-8 on desktop
- **Component Spacing:** gap-4 between cards, mb-6 between sections
- **Form Fields:** space-y-4 for vertical rhythm

**Grid Structure:**
- **Sidebar:** Fixed width 64 (w-64) on desktop, collapsible on mobile
- **Main Content:** flex-1 with max-width constraints where needed
- **Card Grids:** grid-cols-1 md:grid-cols-2 lg:grid-cols-3 with gap-4

## Component Library

### Navigation - Sidebar
- **Position:** Fixed left sidebar (dark background - slate-900)
- **Width:** w-64 on desktop, full-width drawer on mobile
- **Logo/Brand:** Top section with Go3Axe branding in emerald-500
- **User Info:** Display UID in mono font below logo
- **Navigation Items:** 
  - Vertical list with icons (Heroicons)
  - Active state: emerald-500 background, white text
  - Inactive: slate-400 text with hover to slate-300
  - Padding: px-4 py-3 per item

### Cards (Primary Content Container)
- **Background:** bg-slate-800 with subtle border (border-slate-700)
- **Rounded Corners:** rounded-lg
- **Padding:** p-6
- **Hover State:** hover:border-emerald-500/50 for interactive cards
- **Shadow:** None or very subtle shadow for depth

### Modals (Critical for UX)
- **Backdrop:** bg-black/70 overlay covering viewport
- **Modal Container:** 
  - max-w-lg centered
  - bg-slate-800, rounded-xl
  - p-6 or p-8
  - border border-slate-700
- **Header:** text-xl font-bold mb-6
- **Form Layout:** space-y-4 for form fields
- **Footer Actions:** flex justify-end gap-3 for buttons

### Buttons
- **Primary (Verde Neon):** 
  - bg-emerald-500, text-white
  - hover:bg-emerald-600, active:bg-emerald-700
  - px-4 py-2, rounded-md, font-medium
- **Secondary/Cancel:** 
  - bg-slate-700, text-slate-300
  - hover:bg-slate-600
  - Same padding and rounding as primary
- **Danger/Delete:** bg-red-600, hover:bg-red-700

### Form Inputs
- **Background:** bg-slate-900
- **Border:** border-slate-700, focus:border-emerald-500
- **Text:** text-white placeholder-slate-500
- **Padding:** px-4 py-2
- **Rounded:** rounded-md

### Status Badges
- **A Fazer:** bg-slate-700, text-slate-300
- **Em Progresso:** bg-emerald-500/20, text-emerald-400, border border-emerald-500/50
- **Concluído:** bg-slate-600, text-slate-400 with strikethrough option
- **Common:** px-3 py-1, rounded-full, text-sm, font-medium

### Task Cards
- **Layout:** Vertical stack with clear sections
- **Title:** text-lg font-semibold mb-2
- **Metadata Row:** flex items-center gap-4 (empresa, data, status)
- **Description:** text-sm text-slate-400 mt-2
- **Actions:** Icon buttons (edit, delete) in top-right or bottom-right
  - text-slate-400, hover:text-emerald-500

## Icons
**Library:** Heroicons (outline for most, solid for active states)
**Size:** w-5 h-5 for inline icons, w-6 h-6 for prominent actions
**Color:** Inherit from parent or text-slate-400 with hover:text-emerald-500

## Responsive Behavior
- **Mobile (< md):** Single column, full-width sidebar drawer, stacked cards
- **Tablet (md-lg):** 2-column grids, visible sidebar
- **Desktop (lg+):** 3-column grids, full layout with fixed sidebar

## Animations
**Minimal and Purposeful:**
- Modal entrance: fade-in + scale from 95% to 100% (150ms)
- Sidebar toggle: slide transition (200ms)
- Button hover: smooth color transition (150ms)
- NO scroll animations, parallax, or decorative effects

## Images
**Not Required:** This is a data-focused productivity tool without marketing elements. No hero images or decorative imagery needed.

## Special Considerations
- **No Native Alerts:** All confirmations via custom modals with proper dark styling
- **Real-time Indicators:** Subtle pulse or dot indicator when data updates (optional emerald-500 glow)
- **Empty States:** Centered message with icon, text-slate-500, suggesting next action
- **Loading States:** Emerald-500 spinner or skeleton screens matching card structure