## Packages
(none needed)

## Notes
Uses existing shadcn/ui components already present in repo (button, dialog, tooltip, toaster).
Dark mode supported via `.dark` class on `html` (no theme toggle required for MVP).
Wordle flow: create game on load (POST /api/wordle/games) then GET /api/wordle/games/:id; submit guesses via POST /api/wordle/games/:id/guesses.
