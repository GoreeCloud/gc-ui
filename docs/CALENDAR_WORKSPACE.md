# Adaptive calendar reference — deferred lab

A fictional date-only month and agenda reference using shared tokens and rows.
Monday-first Gregorian grid, native date input, selected-day/month agenda,
bounded previous/next navigation, event details and keyboard roving focus.
At under 308 CSS px of workspace capacity, the grid is replaced by the
native date input and agenda; focused dates recover to the input on resize.
The sample is December 10, 2026, not a live current-day indicator. Month
navigation clamps day-of-month, and date-only UTC arithmetic avoids DST
offsets. The fixed 2026–2027 range is a fixture boundary, not a product limit.
No real events, recurrence, timezone scheduling, invitations, CalDAV,
network, persistence or permission changes. Native and web Calendar
consumer work and the separate conformance pilot remain independent.
Date arithmetic tests cover a complete 400-year Gregorian cycle (4,800
months). Browser tests cover 12 layout/theme cases per engine, agenda scope,
details, bounds and focus. Physical devices, real calendar interoperability,
screen readers and independent visual acceptance remain separate.

Compact month navigation groups three controls under the month heading. The
320px fallback retains the complete date input and both agenda scopes.
